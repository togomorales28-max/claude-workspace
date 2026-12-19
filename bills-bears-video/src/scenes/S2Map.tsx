import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Cam, Env, LightBeam } from "../three/common";
import { CITIES, MapArc, USMap } from "../three/USMap";
import { Label3D } from "../three/Label3D";
import { Particles } from "../three/World";
import { cue } from "../lib/cues";
import { C, FONT_COND, FONT_DISPLAY } from "../lib/theme";
import { easeInOutCubic, easeOutBack, easeOutExpo, lerp, prog, useTime } from "../lib/time";
import { Counter, Kicker, Reveal } from "../overlays/Text";

const Pin: React.FC<{ at: [number, number]; k: number; color: string; ring: string; t: number }> = ({ at, k, color, ring, t }) => {
  if (k <= 0) return null;
  const s = easeOutBack(k);
  const pulse = (t * 1.4) % 1;
  return (
    <group position={[at[0], at[1], 0.45]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 1.2 * s]} scale={[1, s, 1]}><cylinderGeometry args={[0.06, 0.06, 2.4, 16]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
      <mesh position={[0, 0, 2.5 * s]} scale={s}><sphereGeometry args={[0.22, 24, 16]} /><meshBasicMaterial color={ring} toneMapped={false} /></mesh>
      <mesh scale={0.4 + pulse * 1.6}><ringGeometry args={[0.8, 0.9, 48]} /><meshBasicMaterial color={ring} transparent opacity={(1 - pulse) * 0.8} toneMapped={false} /></mesh>
      <pointLight position={[0, 0, 1]} color={ring} intensity={6 * s} distance={6} />
    </group>
  );
};

export const S2Map: React.FC = () => {
  const t = useTime();
  const L = t - 4;
  // cámara: vista general → acercamiento a los Grandes Lagos → órbita baja
  const k1 = easeInOutCubic(prog(L, 0, 2.2));
  const k2 = easeInOutCubic(prog(L, 2.0, 4.2));
  const mid: [number, number] = [(CITIES.chicago[0] + CITIES.buffalo[0]) / 2, (CITIES.chicago[1] + CITIES.buffalo[1]) / 2];
  const look: [number, number, number] = [lerp(0, mid[0], k1), lerp(-2, mid[1], k1), 0];
  const pos: [number, number, number] = [
    lerp(lerp(-2, mid[0] - 1, k1), mid[0] + 2.5, k2),
    lerp(lerp(-26, mid[1] - 9, k1), mid[1] - 8.5, k2),
    lerp(lerp(30, 7.5, k1), 5.2, k2),
  ];
  const dim = 1 - 0.55 * prog(L, 3.0, 3.6);
  return (
    <AbsoluteFill>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 40, position: [0, -20, 20], up: [0, 0, 1] }}>
        <color attach="background" args={["#03060d"]} />
        <Env intensity={0.6} />
        <Cam pos={pos} look={look} fov={42} zUp />
        <ambientLight intensity={0.4} />
        <directionalLight position={[-10, -10, 20]} intensity={1.6} color="#9cc4ff" />
        <group scale={dim < 1 ? 1 : 1}>
          <USMap glow={dim} />
          {/* rejilla de fondo */}
          <gridHelper args={[80, 80, "#10213d", "#0b1730"]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.05]} />
          <Pin at={CITIES.chicago} k={prog(L, 0.55, 0.95)} color={C.chiNavyLight} ring={C.chiOrange} t={t} />
          <Pin at={CITIES.buffalo} k={prog(L, 0.85, 1.25)} color={C.bufBlue} ring={C.bufRed} t={t} />
          <MapArc from={CITIES.chicago} to={CITIES.buffalo} k={easeInOutCubic(prog(L, 1.2, 2.4))} height={2.6} />
          <Label3D text="CHICAGO" sub="NFC NORTE" color={C.chiOrange} position={[CITIES.chicago[0] - 2.6, CITIES.chicago[1], 4.4]} scale={2.0} opacity={prog(L, 0.8, 1.1)} />
          <Label3D text="BUFFALO" sub="AFC ESTE" color={C.bufRed} position={[CITIES.buffalo[0] + 2.4, CITIES.buffalo[1], 5.6]} scale={2.0} opacity={prog(L, 1.1, 1.4)} />
          <LightBeam position={[CITIES.chicago[0], CITIES.chicago[1], 14]} target={[CITIES.chicago[0], CITIES.chicago[1], 0]} color={C.chiOrange} opacity={0.22} length={14} radius={1.4} />
          <LightBeam position={[CITIES.buffalo[0], CITIES.buffalo[1], 14]} target={[CITIES.buffalo[0], CITIES.buffalo[1], 0]} color={C.bufBlue} opacity={0.26} length={14} radius={1.4} />
          <Particles t={t} count={500} area={[40, 40, 14]} center={[mid[0], mid[1], 7]} color="#7fa8ff" size={0.08} fall={0.4} drift={0.3} additive opacity={0.7} />
        </group>
      </ThreeCanvas>
      <Reveal t={t} a={4.2} b={7.0} style={{ top: 190, left: 0, right: 0, textAlign: "center" }}>
        <Kicker>Highmark Stadium · Buffalo, NY</Kicker>
      </Reveal>
      <RecordCards t={t} />
    </AbsoluteFill>
  );
};

/** Tarjetas de récord con contadores (11-2 y 11-2). */
const RecordCards: React.FC<{ t: number }> = ({ t }) => {
  const W = cue("s2", "11"), Lz = cue("s2", "2");
  if (t < W - 0.17) return null;
  const card = (name: string, c1: string, c2: string, i: number) => {
    const k = easeOutExpo(prog(t, W - 0.17 + i * 0.12, W + 0.43 + i * 0.12));
    const slam = easeOutBack(prog(t, W + 0.98, W + 1.33));
    const y = i === 0 ? lerp(0, 36, slam) : lerp(0, -36, slam);
    return (
      <div style={{ transform: `translateX(${(1 - k) * (i === 0 ? -1100 : 1100)}px) translateY(${y}px) skewX(-8deg)`, background: `linear-gradient(100deg, ${c1} 0%, ${c1} 62%, ${c2} 62.2%, ${c2} 100%)`, boxShadow: `0 20px 60px rgba(0,0,0,0.6), 0 0 50px ${c1}88`, padding: "26px 50px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", width: 860, border: "3px solid rgba(255,255,255,0.18)" }}>
        <span style={{ fontFamily: FONT_DISPLAY, fontSize: 150, color: "#fff", lineHeight: 0.9, transform: "skewX(8deg)" }}>{name}</span>
        <span style={{ fontFamily: FONT_DISPLAY, fontSize: 190, color: C.yellow, lineHeight: 0.9, transform: "skewX(8deg)", textShadow: "0 0 40px rgba(255,214,10,0.55)" }}>
          <Counter t={t} a={W} b={W + 0.83} from={0} to={11} />-<span style={{ display: "inline-block", opacity: t >= Lz ? 1 : 0.18, transform: `scale(${t >= Lz ? 1 + 0.5 * (1 - prog(t, Lz, Lz + 0.26)) : 1})` }}>{t >= Lz ? 2 : "?"}</span>
        </span>
      </div>
    );
  };
  const stamp = easeOutBack(prog(t, W + 1.08, W + 1.38));
  return (
    <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 120 }}>
      {card("BUFFALO", C.bufBlue, C.bufRed, 0)}
      {card("CHICAGO", C.chiNavyLight, C.chiOrange, 1)}
      <div style={{ position: "absolute", top: 268, transform: `scale(${stamp}) rotate(-4deg)`, opacity: stamp > 0 ? 1 : 0, background: C.yellow, color: C.ink, fontFamily: FONT_COND, fontWeight: 800, fontStyle: "italic", fontSize: 58, padding: "6px 30px 0", letterSpacing: 3 }}>
        = MISMO RÉCORD
      </div>
    </div>
  );
};
