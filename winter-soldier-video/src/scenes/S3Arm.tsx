import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Cam, Env, Fog, LightBeam } from "../three/common";
import { Ball } from "../three/Ball";
import { Particles } from "../three/World";
import { C, FONT_COND, FONT_DISPLAY } from "../lib/theme";
import { cue } from "../lib/cues";
import { easeInOutCubic, easeOutBack, easeOutExpo, lerp, prog, useTime } from "../lib/time";
import { Kicker, Reveal } from "../overlays/Text";

/** Estela de la espiral del balón (cinta aditiva). */
const Trail: React.FC<{ head: number }> = ({ head }) => (
  <mesh position={[head - 6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
    <cylinderGeometry args={[0.02, 0.55, 12, 24, 1, true]} />
    <meshBasicMaterial color="#9fd3ff" transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
  </mesh>
);

export const S3Arm: React.FC = () => {
  const t = useTime();
  const L = t - 16.5;
  // cámara lenta: el balón avanza despacio por +X girando sobre su eje largo
  const x = L * 1.1;
  const spin = L * 5.5;
  const shot = Math.min(4, Math.floor(L / 2.05));
  const cams: { pos: [number, number, number]; look: [number, number, number]; fov: number }[] = [
    { pos: [x - 1.5, 0.6, 6.4], look: [x, 0, 0], fov: 38 },
    { pos: [x - 6, 0.8, 1.2], look: [x + 2, 0, 0], fov: 46 },
    { pos: [x + 6, 0.5, 2], look: [x, 0, 0], fov: 40 },
    { pos: [x + Math.cos(L) * 5.5, 1.8, Math.sin(L) * 5.5], look: [x, 0, 0], fov: 40 },
    { pos: [x + lerp(8, 2.2, easeInOutCubic(prog(L, 8.2, 10.1))), 0.3, 0.8], look: [x, 0, 0], fov: 50 },
  ];
  const c = cams[shot];
  return (
    <AbsoluteFill>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 40, position: [0, 0, 4] }}>
        <color attach="background" args={["#040a16"]} />
        <Fog color="#0a1526" near={4} far={30} />
        <Env intensity={0.7} />
        <Cam pos={c.pos} look={[c.look[0], c.look[1] - 0.35, c.look[2]]} fov={c.fov} />
        <spotLight position={[x - 2, 5, 4]} intensity={90} angle={0.5} penumbra={1} color="#e8f3ff" />
        <spotLight position={[x + 3, -2, -3]} intensity={60} angle={0.6} penumbra={1} color={C.red} />
        <pointLight position={[x, 1.5, 2]} intensity={6} color={C.iceGlow} />
        <group position={[x, 0, 0]} rotation={[spin, 0.0, 0.12]}><Ball scale={0.9} /></group>
        <Trail head={x - 0.9} />
        <LightBeam position={[x, 12, -4]} target={[x, -3, 0]} opacity={0.1} length={16} radius={3} color="#cfe6ff" />
        {/* tormenta: nieve que viaja en sentido contrario (sensación de velocidad) */}
        <group position={[x, 0, 0]}>
          <Particles t={t} count={3500} area={[18, 14, 14]} center={[0, 0, 0]} size={0.05} fall={1.2} drift={2.5} seed={31} />
          <Particles t={t} count={400} area={[8, 6, 3]} center={[0, 0, 2.2]} size={0.13} fall={1.5} drift={2} seed={32} opacity={0.55} />
        </group>
      </ThreeCanvas>
      <Reveal t={t} a={16.7} b={cue("s3", "Mide") - 0.1} style={{ top: 170, left: 60 }}>
        <Kicker bg={C.red} color="#fff">Josh Allen · QB #17</Kicker>
      </Reveal>
      <Reveal t={t} a={16.9} b={cue("s3", "Mide") - 0.1} style={{ top: 240, left: 60, right: 60 }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 100, color: "#fff", lineHeight: 0.9 }}>UNA COMBINACIÓN <span style={{ color: C.ice }}>POCO COMÚN</span></div>
      </Reveal>
      <PhysicalHud t={t} />
    </AbsoluteFill>
  );
};

/** Ficha física: estatura (regla), peso y brazo (indicador sin cifra inventada). */
const PhysicalHud: React.FC<{ t: number }> = ({ t }) => {
  const H = cue("s3", "Mide"), W = cue("s3", "pesa"), A = cue("s3", "posee");
  if (t < H - 0.1) return null;
  const kh = easeOutExpo(prog(t, H - 0.1, H + 0.9));
  const kw = easeOutBack(prog(t, W, W + 0.4));
  const ka = easeInOutCubic(prog(t, A, A + 1.4));
  const card: React.CSSProperties = { background: "rgba(6,14,28,0.82)", border: "2px solid rgba(191,230,255,0.35)", boxShadow: `0 0 40px ${C.iceGlow}33`, padding: "16px 26px 8px" };
  return (
    <div style={{ position: "absolute", top: 180, left: 60, right: 60, display: "flex", gap: 30 }}>
      {/* regla de estatura */}
      <div style={{ ...card, width: 300, height: 860, position: "relative", padding: 0, opacity: prog(t, H - 0.1, H + 0.2) }}>
        {[...Array(21)].map((_, i) => (<div key={i} style={{ position: "absolute", left: 0, width: i % 5 === 0 ? 70 : 36, height: 3, background: "rgba(220,235,255,0.6)", bottom: 20 + i * 40 }} />))}
        <div style={{ position: "absolute", left: 90, right: 20, bottom: 20, height: `${kh * 784}px`, background: `linear-gradient(0deg, ${C.navy}, ${C.iceGlow})`, opacity: 0.9 }} />
        <div style={{ position: "absolute", left: 80, right: 10, bottom: 20 + kh * 784 - 4, height: 6, background: C.yellow, boxShadow: `0 0 20px ${C.yellow}` }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 40 + (1 - kh) * 700, textAlign: "center", fontFamily: FONT_DISPLAY, fontSize: 120, color: C.yellow, textShadow: "0 6px 20px rgba(0,0,0,0.8)" }}>1,96 M</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 150 + (1 - kh) * 700, textAlign: "center", fontFamily: FONT_COND, fontWeight: 700, fontSize: 44, color: C.silver, letterSpacing: 4 }}>6'5"</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 30, flex: 1 }}>
        {t >= W && (
          <div style={{ ...card, transform: `scale(${kw})`, transformOrigin: "left top" }}>
            <div style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: 40, letterSpacing: 6, color: C.silver }}>PESO</div>
            <div style={{ fontFamily: FONT_DISPLAY, fontSize: 150, color: C.yellow, lineHeight: 0.9 }}>+100 KG</div>
            <div style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: 36, color: "#fff", letterSpacing: 2 }}>OFICIAL: 237 LB (108 KG)</div>
          </div>
        )}
        {t >= A && (
          <div style={{ ...card, opacity: prog(t, A, A + 0.3) }}>
            <div style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: 40, letterSpacing: 6, color: C.silver }}>BRAZO</div>
            <svg width={380} height={210} viewBox="0 0 380 210">
              <path d="M30 190 A160 160 0 0 1 350 190" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth={26} strokeLinecap="round" />
              <path d="M30 190 A160 160 0 0 1 350 190" fill="none" stroke="url(#g)" strokeWidth={26} strokeLinecap="round" strokeDasharray={503} strokeDashoffset={503 * (1 - ka * 0.94)} />
              <defs><linearGradient id="g"><stop offset="0" stopColor={C.iceGlow} /><stop offset="1" stopColor={C.red} /></linearGradient></defs>
              <line x1={190} y1={190} x2={190 + Math.cos(Math.PI * (1 - ka * 0.94)) * 130} y2={190 - Math.sin(Math.PI * (1 - ka * 0.94)) * 130} stroke="#fff" strokeWidth={8} strokeLinecap="round" />
            </svg>
            <div style={{ fontFamily: FONT_DISPLAY, fontSize: 66, color: "#fff", lineHeight: 0.95 }}>DE LOS MÁS <span style={{ color: C.yellow }}>POTENTES</span> DE LA LIGA</div>
          </div>
        )}
      </div>
    </div>
  );
};
