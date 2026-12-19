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
    <>
    {/* cabecera: quién y cuánto mide */}
    <div style={{ position: "absolute", top: 150, left: 60, right: 60, opacity: prog(t, H - 0.1, H + 0.25), transform: `translateY(${(1 - kh) * -30}px)` }}>
      <Kicker bg={C.red} color="#fff">Josh Allen · QB #17</Kicker>
      <div style={{ display: "flex", alignItems: "baseline", gap: 24, marginTop: 8 }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 150, color: C.yellow, lineHeight: 0.9, textShadow: "0 6px 20px rgba(0,0,0,0.8)" }}>1,96 M</div>
        <div style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: 56, color: C.silver, letterSpacing: 4 }}>6'5"</div>
      </div>
    </div>
    <div style={{ position: "absolute", top: 380, left: 60, right: 60, display: "flex", gap: 30 }}>
      {/* regla de estatura con figura estilizada del #17 (de espaldas, sin rostro) */}
      <div style={{ ...card, width: 430, height: 800, position: "relative", padding: 0, opacity: prog(t, H - 0.1, H + 0.2), overflow: "hidden" }}>
        {[...Array(21)].map((_, i) => (<div key={i} style={{ position: "absolute", left: 0, width: i % 5 === 0 ? 60 : 30, height: 3, background: "rgba(220,235,255,0.6)", bottom: 20 + i * 37 }} />))}
        <div style={{ position: "absolute", left: 78, right: 12, bottom: 20, height: 740, clipPath: `inset(${(1 - kh) * 100}% 0 0 0)` }}>
          <PlayerBack />
        </div>
        <div style={{ position: "absolute", left: 70, right: 0, bottom: 20 + kh * 740 - 3, height: 6, background: C.yellow, boxShadow: `0 0 20px ${C.yellow}` }} />
        <div style={{ position: "absolute", left: 70, right: 0, bottom: 20 + kh * 740 - 30, height: 30, background: `linear-gradient(0deg, transparent, ${C.yellow}55)` }} />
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
    </>
  );
};

/** Jugador estilizado #17 de espaldas: uniforme genérico, sin logos ni rostro. */
const PlayerBack: React.FC = () => (
  <svg viewBox="0 0 160 400" width="100%" height="100%" preserveAspectRatio="xMidYMax meet">
    <defs>
      <linearGradient id="jer" x1="0" x2="1"><stop offset="0" stopColor="#b9c4d0" /><stop offset="0.5" stopColor="#f6f9fc" /><stop offset="1" stopColor="#b9c4d0" /></linearGradient>
      <linearGradient id="hel" x1="0" x2="1"><stop offset="0" stopColor="#9aa7b5" /><stop offset="0.45" stopColor="#f3f7fb" /><stop offset="1" stopColor="#8794a3" /></linearGradient>
      <linearGradient id="pan" x1="0" x2="1"><stop offset="0" stopColor="#aeb9c6" /><stop offset="0.5" stopColor="#f1f4f8" /><stop offset="1" stopColor="#aeb9c6" /></linearGradient>
    </defs>
    {/* brazos */}
    <path d="M14 112 Q6 160 10 228 L26 230 Q28 170 34 122 Z" fill="#0b1b3c" />
    <path d="M146 112 Q154 160 150 228 L134 230 Q132 170 126 122 Z" fill="#0b1b3c" />
    <ellipse cx="18" cy="236" rx="10" ry="12" fill="#1c2633" />
    <ellipse cx="142" cy="236" rx="10" ry="12" fill="#1c2633" />
    {/* piernas */}
    <rect x="36" y="290" width="34" height="80" rx="8" fill="#0d2a66" />
    <rect x="90" y="290" width="34" height="80" rx="8" fill="#0d2a66" />
    <rect x="36" y="318" width="34" height="7" fill={C.red} /><rect x="90" y="318" width="34" height="7" fill={C.red} />
    <rect x="30" y="366" width="44" height="22" rx="9" fill="#141b24" />
    <rect x="86" y="366" width="44" height="22" rx="9" fill="#141b24" />
    {/* pantalón */}
    <path d="M32 200 L128 200 L130 300 L90 300 L80 250 L70 300 L30 300 Z" fill="url(#pan)" />
    <path d="M31 210 L35 298 L41 298 L37 210 Z" fill={C.red} /><path d="M129 210 L125 298 L119 298 L123 210 Z" fill={C.red} />
    <rect x="31" y="198" width="98" height="8" fill="#0d2a66" />
    {/* jersey con hombreras */}
    <path d="M18 80 Q80 62 142 80 L156 118 L134 126 L130 202 L30 202 L26 126 L4 118 Z" fill="url(#jer)" />
    <path d="M8 108 L154 108" stroke="#fff" strokeWidth="4" opacity="0.0" />
    <path d="M6 112 L28 120" stroke={C.red} strokeWidth="6" /><path d="M154 112 L132 120" stroke={C.red} strokeWidth="6" />
    <text x="80" y="104" textAnchor="middle" fontFamily="Bebas" fontSize="19" letterSpacing="2" fill="#0d2a66">ALLEN</text>
    <text x="80" y="186" textAnchor="middle" fontFamily="Bebas" fontSize="86" fill="#1f5fd0" stroke={C.red} strokeWidth="2.5">17</text>
    {/* cuello y casco (vista trasera) */}
    <rect x="68" y="56" width="24" height="18" rx="4" fill="#0b1b3c" />
    <ellipse cx="80" cy="34" rx="27" ry="31" fill="url(#hel)" />
    <rect x="76" y="3" width="8" height="60" rx="3" fill={C.red} />
    <path d="M54 50 Q80 66 106 50" stroke="#0d2a66" strokeWidth="5" fill="none" />
  </svg>
);
