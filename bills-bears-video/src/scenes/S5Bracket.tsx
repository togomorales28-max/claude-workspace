import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Cam, Env, LightBeam } from "../three/common";
import { Particles, Trophy } from "../three/World";
import { cue } from "../lib/cues";
import { C, FONT_COND, FONT_DISPLAY } from "../lib/theme";
import { easeInOutCubic, easeOutBack, easeOutExpo, lerp, prog, useTime } from "../lib/time";
import { Kicker, Reveal } from "../overlays/Text";

/** Línea luminosa (núcleo + halo) que se dibuja según k. */
const GlowPath: React.FC<{ pts: [number, number, number][]; k: number; color: string; width?: number }> = ({ pts, k, color, width = 0.09 }) => {
  const { core, halo, curve } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.05);
    return { curve, core: new THREE.TubeGeometry(curve, 200, width, 8), halo: new THREE.TubeGeometry(curve, 200, width * 3.2, 8) };
  }, [pts, width]);
  const n = Math.floor(200 * 8 * 6 * Math.min(1, Math.max(0, k)));
  core.setDrawRange(0, n); halo.setDrawRange(0, n);
  const head = curve.getPoint(Math.min(1, Math.max(0.0001, k)));
  return (
    <group>
      <mesh geometry={core}><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>
      <mesh geometry={halo}><meshBasicMaterial color={color} transparent opacity={0.55} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      {k > 0.01 && k < 0.999 && (<mesh position={head}><sphereGeometry args={[width * 4, 16, 12]} /><meshBasicMaterial color="#fff" toneMapped={false} /></mesh>)}
    </group>
  );
};

/** Nodo del cuadro (ronda). */
const Node: React.FC<{ p: [number, number, number]; on: number; color: string }> = ({ p, on, color }) => (
  <group position={p}>
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.55, 0.55, 0.12, 6]} /><meshPhysicalMaterial color="#0d1220" metalness={0.8} roughness={0.25} emissive={color} emissiveIntensity={on * 1.8} /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.62, 0.04, 8, 6]} /><meshBasicMaterial color={on > 0.5 ? "#fff" : "#36405a"} toneMapped={false} /></mesh>
  </group>
);

// Cuadro vertical: AFC por la izquierda, NFC por la derecha; convergen arriba en el trofeo.
const AFC: [number, number, number][] = [[-3.2, -7.5, 0], [-3.2, -4.5, 0], [-2.2, -1.5, 0], [-0.9, 1.6, 0], [0, 4.2, 0]];
const NFC: [number, number, number][] = AFC.map(([x, y, z]) => [-x, y, z]);
const ROUNDS = ["RONDA 1", "RONDA DIVISIONAL", "FINAL DE CONFERENCIA"];

export const S5Bracket: React.FC = () => {
  const t = useTime();
  const L = t - 28;
  const R0 = cue("s5", "si"), SB = cue("s5", "Super", 0);
  const draw = easeInOutCubic(prog(t, R0, SB));
  const nodeOn = (i: number) => (draw >= i / 4 ? 1 : 0);
  const arrive = easeOutExpo(prog(t, SB, SB + 0.6));
  const cams: [number, number, number][] = [[0, -6, 18], [3, -2, 18.5], [-3, -1, 18], [0, 3, 11]];
  const k = L < 2 ? prog(L, 0, 2) : L < 4 ? prog(L, 2, 4) : L < 6 ? prog(L, 4, 6) : prog(L, 6, 8);
  const shot = Math.min(3, Math.floor(L / 2));
  const from = cams[shot], to = cams[Math.min(3, shot + 1)];
  const e = easeInOutCubic(k);
  const pos: [number, number, number] = [lerp(from[0], to[0], e), lerp(from[1], to[1], e), lerp(from[2], to[2], e)];
  const look: [number, number, number] = shot === 3 ? [0, lerp(0, 4.6, easeInOutCubic(prog(L, 6, 8))), 0] : [0, shot === 0 ? -1.2 : 0, 0];
  return (
    <AbsoluteFill>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 50, position: [0, -10, 8] }}>
        <color attach="background" args={["#04050a"]} />
        <Env intensity={1} />
        <Cam pos={pos} look={look} fov={50} />
        <ambientLight intensity={0.25} />
        <spotLight position={[0, 9, 6]} intensity={160 + arrive * 300} angle={0.45} penumbra={0.7} color="#fff1cf" />
        <pointLight position={[-6, -4, 3]} intensity={30} color={C.bufBlue} />
        <pointLight position={[6, -4, 3]} intensity={30} color={C.chiOrange} />
        {/* rejilla */}
        <gridHelper args={[60, 60, "#16203a", "#0d1428"]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.6]} />
        <GlowPath pts={AFC} k={draw} color={C.bufBlue} />
        <GlowPath pts={AFC.map(([x, y, z]) => [x - 0.25, y, z])} k={draw} color={C.bufRed} width={0.04} />
        <GlowPath pts={NFC} k={draw} color={C.chiOrange} />
        <GlowPath pts={NFC.map(([x, y, z]) => [x + 0.25, y, z])} k={draw} color={C.chiNavyLight} width={0.04} />
        {AFC.slice(0, 4).map((p, i) => (<Node key={"a" + i} p={p} on={nodeOn(i)} color={C.bufBlue} />))}
        {NFC.slice(0, 4).map((p, i) => (<Node key={"n" + i} p={p} on={nodeOn(i)} color={C.chiOrange} />))}
        <group position={[0, 4.4, 0]} rotation={[0.15, t * 0.6, 0]} scale={0.72 + arrive * 0.12}>
          <Trophy glow={arrive} />
        </group>
        <LightBeam position={[0, 14, 3]} target={[0, 4.6, 0]} opacity={0.08 + arrive * 0.15} length={12} radius={3} color="#ffe2a0" />
        <Particles t={t} count={800} area={[24, 24, 6]} center={[0, 0, 1]} color="#ffd98a" size={0.06} fall={0.5} additive opacity={0.8} />
      </ThreeCanvas>
      <BracketHud t={t} />
    </AbsoluteFill>
  );
};

const BracketHud: React.FC<{ t: number }> = ({ t }) => {
  const side = (label: string, sub: string, c1: string, c2: string, left: boolean) => {
    const k = easeOutExpo(prog(t, cue("s5", "conferencias"), cue("s5", "conferencias") + 0.5));
    return (
      <div style={{ position: "absolute", top: 330, [left ? "left" : "right"]: 60, textAlign: left ? "left" : "right", transform: `translateX(${(1 - k) * (left ? -300 : 300)}px)`, opacity: k } as React.CSSProperties}>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 170, color: "#fff", lineHeight: 0.85, textShadow: `0 0 40px ${c1}` }}>{label}</div>
        <div style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: 44, letterSpacing: 4, color: c2 }}>{sub}</div>
      </div>
    );
  };
  const R0 = cue("s5", "si"), SB = cue("s5", "Super", 0);
  const sb = easeOutBack(prog(t, SB, SB + 0.4));
  const roundIdx = Math.min(2, Math.floor(prog(t, R0, SB) * 3));
  return (
    <>
      <Reveal t={t} a={28.15} b={35.95} style={{ top: 180, left: 0, right: 0, textAlign: "center" }}>
        <Kicker>Escenario hipotético · No es una predicción</Kicker>
      </Reveal>
      {side("AFC", "BUFFALO", C.bufBlue, "#8fb4ff", true)}
      {side("NFC", "CHICAGO", C.chiOrange, C.chiOrange, false)}
      {t > R0 && t < SB && (
        <div style={{ position: "absolute", top: 560, left: 0, right: 0, textAlign: "center", fontFamily: FONT_COND, fontWeight: 700, fontSize: 50, letterSpacing: 8, color: "#cfd8ea" }}>{ROUNDS[roundIdx]}</div>
      )}
      {t > SB && (
        <div style={{ position: "absolute", top: 860, left: 0, right: 0, textAlign: "center", transform: `scale(${sb})` }}>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 190, color: C.yellow, lineHeight: 0.85, textShadow: "0 0 60px rgba(255,214,10,0.6)" }}>SUPER BOWL</div>
          <div style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: 46, letterSpacing: 5, color: "#fff" }}>EL ÚNICO REENCUENTRO POSIBLE</div>
        </div>
      )}
    </>
  );
};
