import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Cam, Env, Fog, LightBeam } from "../three/common";
import { CITIES, USMap } from "../three/USMap";
import { Label3D } from "../three/Label3D";
import { Particles } from "../three/World";
import { Ball } from "../three/Ball";
import { frostTexture } from "../three/ice";
import { C, FONT_COND, FONT_DISPLAY } from "../lib/theme";
import { cue } from "../lib/cues";
import { easeInOutCubic, easeOutBack, easeOutExpo, lerp, prog, rng, shake, useTime } from "../lib/time";
import { Kicker, Reveal } from "../overlays/Text";

/** Ráfagas de viento: trazos luminosos que barren el mapa. */
const Wind: React.FC<{ t: number; center: [number, number]; k: number }> = ({ t, center, k }) => {
  const data = useMemo(() => { const r = rng(55); return [...Array(70)].map(() => ({ y: (r() - 0.5) * 14, z: 0.6 + r() * 3, sp: 6 + r() * 8, len: 0.8 + r() * 2.2, ph: r() * 40 })); }, []);
  return (
    <group position={[center[0], center[1], 0]}>
      {data.map((d, i) => { const x = ((t * d.sp + d.ph) % 30) - 15; return (
        <mesh key={i} position={[x, d.y, d.z]} rotation={[0, 0, -0.12]}>
          <planeGeometry args={[d.len, 0.035]} />
          <meshBasicMaterial color="#cfe8ff" transparent opacity={0.55 * k * Math.sin(((x + 15) / 30) * Math.PI)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>); })}
    </group>
  );
};

export const S2Buffalo: React.FC = () => {
  const t = useTime();
  const L = t - 6;
  const BALL = cue("s2", "balón") - 0.25;
  const B = CITIES.buffalo;
  const k1 = easeInOutCubic(prog(L, 0, 2.5));
  const k2 = easeInOutCubic(prog(L, 2.3, 5.5));
  const pos: [number, number, number] = [
    lerp(lerp(-1, B[0] - 3, k1), B[0] + 2.0, k2),
    lerp(lerp(-24, B[1] - 10, k1), B[1] - 9, k2),
    lerp(lerp(30, 9, k1), 5.5, k2),
  ];
  const look: [number, number, number] = [lerp(0, B[0], k1), lerp(-2, B[1], k1), lerp(0, 0.6, k2)];
  const storm = prog(L, 2.0, 4.0);
  const ballShot = t >= BALL;
  const bt = t - BALL;
  const sh = shake(t, 0.03 + 0.05 * storm);
  return (
    <AbsoluteFill>
      {!ballShot ? (
        <ThreeCanvas width={1080} height={1920} camera={{ fov: 42, position: [0, -20, 20], up: [0, 0, 1] }}>
          <color attach="background" args={["#030812"]} />
          <Env intensity={0.5} />
          <Cam pos={[pos[0] + sh.x, pos[1], pos[2] + sh.y]} look={look} fov={42} zUp />
          <ambientLight intensity={0.35} />
          <directionalLight position={[-10, -10, 20]} intensity={1.4} color="#9cc4ff" />
          <USMap />
          <gridHelper args={[80, 80, "#10213d", "#0b1730"]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.05]} />
          <group position={[B[0], B[1], 0.45]}>
            <mesh><cylinderGeometry args={[0.07, 0.07, 0.01, 8]} /><meshBasicMaterial color="#fff" /></mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 1.3]}><cylinderGeometry args={[0.05, 0.05, 2.6, 12]} /><meshBasicMaterial color={C.red} toneMapped={false} /></mesh>
            <mesh position={[0, 0, 2.7]}><sphereGeometry args={[0.2, 20, 14]} /><meshBasicMaterial color="#fff" toneMapped={false} /></mesh>
            <mesh scale={0.5 + ((t * 1.3) % 1) * 2}><ringGeometry args={[0.8, 0.9, 48]} /><meshBasicMaterial color={C.iceGlow} transparent opacity={1 - ((t * 1.3) % 1)} toneMapped={false} /></mesh>
            <pointLight position={[0, 0, 1]} color={C.iceGlow} intensity={8} distance={6} />
          </group>
          <Label3D text="BUFFALO" sub="NUEVA YORK" color={C.red} position={[B[0] - 2.6, B[1], 4.6]} scale={1.8} opacity={prog(L, 1.2, 1.6)} />
          <LightBeam position={[B[0], B[1], 16]} target={[B[0], B[1], 0]} color={C.iceGlow} opacity={0.22} length={16} radius={1.6} />
          <Wind t={t} center={B} k={storm} />
          {/* nieve sobre el mapa (cae en -Z) */}
          <group rotation={[Math.PI / 2, 0, 0]} position={[B[0], B[1], 6]}>
            <Particles t={t} count={2500} area={[30, 14, 30]} center={[0, 0, 0]} size={0.07} fall={2.4 * storm + 0.3} drift={0.9} seed={12} opacity={0.85 * storm + 0.1} />
          </group>
        </ThreeCanvas>
      ) : (
        <ThreeCanvas width={1080} height={1920} camera={{ fov: 36, position: [0, 0, 4] }}>
          <color attach="background" args={["#050b18"]} />
          <Fog color="#0b1626" near={3} far={22} />
          <Env intensity={0.6} />
          <Cam pos={[Math.sin(bt * 0.4) * 0.8, 0.5, 6.2 - bt * 0.2]} look={[0, -0.6, 0]} fov={36} />
          <spotLight position={[-3, 4, 3]} intensity={60} angle={0.6} penumbra={1} color="#d8ecff" />
          <spotLight position={[3, -1, -2]} intensity={40} angle={0.6} penumbra={1} color={C.red} />
          {/* balón que "se escapa": vibración y deslizamiento sobre la mano invisible del viento */}
          <group rotation={[0.25 + Math.sin(bt * 9) * 0.05, 0.6 + bt * 0.9, 0.3 + Math.sin(bt * 13) * 0.08]} position={[Math.sin(bt * 7) * 0.05, Math.sin(bt * 5) * 0.04, 0]}>
            <Ball />
            <mesh scale={[1.03, 0.63, 0.63]} rotation={[0, 0, 0]}>
              <sphereGeometry args={[1, 48, 32]} />
              <meshPhysicalMaterial color="#e8f4ff" transparent opacity={0.22} roughness={0.25} clearcoat={1} bumpMap={frostTexture()} bumpScale={2} depthWrite={false} />
            </mesh>
          </group>
          <Particles t={t} count={1800} area={[8, 10, 8]} center={[0, 0, 0]} size={0.05} fall={3.5} drift={1.6} seed={14} />
          <Particles t={t} count={200} area={[3, 6, 1.5]} center={[0, 0, 2.2]} size={0.12} fall={4} drift={1} seed={15} opacity={0.6} />
        </ThreeCanvas>
      )}
      <Reveal t={t} a={6.2} b={BALL - 0.1} style={{ top: 160, left: 0, right: 0, textAlign: "center" }}>
        <Kicker>Buffalo · Nueva York</Kicker>
      </Reveal>
      <WeatherHud t={t} BALL={BALL} />
    </AbsoluteFill>
  );
};

/** HUD de clima: termómetro que se vacía + iconos de viento y nieve (ilustrativo, sin cifras). */
const WeatherHud: React.FC<{ t: number; BALL: number }> = ({ t, BALL }) => {
  const W0 = cue("s2", "invierno");
  if (t < W0 - 0.2) return null;
  const k = easeOutExpo(prog(t, W0 - 0.2, W0 + 0.3));
  const fall = easeInOutCubic(prog(t, W0, W0 + 3.2));
  const items = [["FRÍO", W0 + 0.2], ["VIENTO", W0 + 1.2], ["NIEVE", W0 + 2.2]] as const;
  if (t >= BALL) {
    const kb = easeOutBack(prog(t, BALL + 0.1, BALL + 0.5));
    const L2 = cue("s2", "lanzamiento");
    return (
      <>
        <div style={{ position: "absolute", top: 220, left: 60, right: 60, transform: `scale(${kb})`, transformOrigin: "left top" }}>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 130, color: "#fff", lineHeight: 0.88 }}>BALÓN <span style={{ color: C.ice }}>CONGELADO</span></div>
          <div style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: 48, letterSpacing: 6, color: C.silver }}>DIFÍCIL DE CONTROLAR</div>
        </div>
        {t > L2 - 0.1 && (
          <div style={{ position: "absolute", top: 520, left: 60, transform: `scale(${easeOutBack(prog(t, L2 - 0.1, L2 + 0.3))})`, transformOrigin: "left top" }}>
            <Kicker bg={C.red} color="#fff">Cada lanzamiento, un desafío</Kicker>
          </div>
        )}
      </>
    );
  }
  return (
    <div style={{ position: "absolute", top: 260, right: 60, display: "flex", gap: 26, alignItems: "flex-start", transform: `translateX(${(1 - k) * 400}px)` }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 18, alignItems: "flex-end", paddingTop: 30 }}>
        {items.map(([label, a]) => { const kk = easeOutExpo(prog(t, a, a + 0.4)); return (
          <div key={label} style={{ opacity: kk, transform: `translateX(${(1 - kk) * 60}px)`, fontFamily: FONT_DISPLAY, fontSize: 84, color: "#fff", lineHeight: 0.9, textShadow: `0 0 30px ${C.iceGlow}` }}>{label}</div>); })}
      </div>
      <div style={{ width: 70, height: 420, borderRadius: 35, border: "5px solid rgba(220,235,255,0.85)", background: "rgba(5,12,24,0.6)", position: "relative", overflow: "hidden", boxShadow: `0 0 40px ${C.iceGlow}66` }}>
        <div style={{ position: "absolute", left: 10, right: 10, bottom: 10, borderRadius: 25, height: `${lerp(92, 8, fall)}%`, background: `linear-gradient(0deg, ${C.iceGlow}, ${lerp(0, 1, 1 - fall) > 0.5 ? C.red : "#bfe6ff"})`, transition: "none" }} />
        {[...Array(7)].map((_, i) => (<div key={i} style={{ position: "absolute", right: 0, width: 18, height: 3, background: "rgba(255,255,255,0.7)", top: 40 + i * 52 }} />))}
      </div>
    </div>
  );
};
