import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Cam, Env, Fog, LightBeam } from "../three/common";
import { Ball } from "../three/Ball";
import { Text3D } from "../three/Text3D";
import { Burst, Particles } from "../three/World";
import { frozenMetal, iceMaterial, frostTexture } from "../three/ice";
import { S1Storm } from "./S1Storm";
import { C, FONT_COND, FONT_DISPLAY } from "../lib/theme";
import { cue } from "../lib/cues";
import { easeInExpo, easeOutExpo, lerp, prog, rng, shake, useTime } from "../lib/time";
import * as THREE from "three";

export const BREAK = 61.0; // impacto del balón congelado contra la pared

/** Pared de hielo fragmentada: cada trozo sale despedido con física determinista. */
const IceWall: React.FC<{ t: number }> = ({ t }) => {
  const shards = useMemo(() => { const r = rng(88); const out = [] as { p: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3; s: [number, number, number] }[];
    for (let ix = 0; ix < 9; ix++) for (let iy = 0; iy < 14; iy++) {
      const p = new THREE.Vector3(-4 + ix + (r() - 0.5) * 0.3, -6.5 + iy + (r() - 0.5) * 0.3, 0);
      const d = Math.hypot(p.x, p.y - 0.5);
      const v = new THREE.Vector3(p.x * (1.5 + r()), p.y * (1 + r()) + 2, 4 + r() * 8).multiplyScalar(1 / (0.6 + d * 0.25));
      out.push({ p, v, w: new THREE.Vector3(r() * 8, r() * 8, r() * 8), s: [0.95 + r() * 0.2, 0.95 + r() * 0.2, 0.5 + r() * 0.3] });
    } return out; }, []);
  const mat = iceMaterial("#d2ecff", 0.86);
  const dt = Math.max(0, t - BREAK);
  return (<>{shards.map((s, i) => {
    const d = Math.hypot(s.p.x, s.p.y - 0.5);
    const local = Math.max(0, dt - d * 0.02);
    const pos: [number, number, number] = [s.p.x + s.v.x * local, s.p.y + s.v.y * local - 9 * local * local, s.p.z + s.v.z * local];
    return (<mesh key={i} position={pos} rotation={[s.w.x * local, s.w.y * local, s.w.z * local]} scale={s.s} material={mat}><boxGeometry args={[1, 1, 1]} /></mesh>);
  })}</>);
};

export const S7Wake: React.FC = () => {
  const t = useTime();
  const k = prog(t, 60, BREAK);
  const ballZ = lerp(-30, 0.6, easeInExpo(k));
  const broke = t >= BREAK;
  const WAKE = cue("s7", "despierta");
  const glow = easeOutExpo(prog(t, WAKE, WAKE + 0.8));
  const sh = shake(t, broke ? 0.35 * Math.exp(-(t - BREAK) * 4) : 0);
  const loopK = prog(t, 64.2, 64.85);
  return (
    <AbsoluteFill>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 46, position: [0, 0, 14] }}>
        <color attach="background" args={["#020610"]} />
        <Fog color="#06101f" near={10} far={60} />
        <Env intensity={1.4} />
        <Cam pos={[sh.x, sh.y + 0.3, lerp(15, 12.5, prog(t, 60, 65))]} look={[0, 0.3, 0]} fov={46} />
        <spotLight position={[0, 8, 10]} intensity={200} angle={0.7} penumbra={0.8} color="#eaf4ff" />
        <pointLight position={[0, 0.5, -4]} intensity={broke ? 80 + glow * 220 : 0} color={C.red} distance={20} />
        {/* número 17 detrás de la pared */}
        <group position={[0, 0.4, -3.5]} scale={lerp(0.85, 1, glow)}>
          <Text3D text="17" size={5.2} depth={1.0} material={frozenMetal("#2a6fe0")} />
          <mesh position={[0, 0, -0.8]}><planeGeometry args={[14, 14]} /><meshBasicMaterial color={C.red} transparent opacity={0.08 + glow * 0.25} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
        </group>
        <IceWall t={t} />
        {/* balón congelado */}
        {(!broke || t < BREAK + 0.6) && (
          <group position={[0, 0.3, broke ? 0.6 + (t - BREAK) * 6 : ballZ]} rotation={[t * 12, 0.3, Math.PI / 2]} scale={1.3}>
            <Ball />
            <mesh scale={[1.04, 0.64, 0.64]}><sphereGeometry args={[1, 40, 28]} /><meshPhysicalMaterial color="#e6f5ff" transparent opacity={0.35} roughness={0.15} clearcoat={1} bumpMap={frostTexture()} bumpScale={2} depthWrite={false} /></mesh>
          </group>
        )}
        {broke && <Burst k={prog(t, BREAK, BREAK + 1.8)} origin={[0, 0.3, 0.5]} color="#eef8ff" count={900} speed={14} size={0.14} seed={99} gravity={6} />}
        <LightBeam position={[0, 14, -3]} target={[0, -4, -3]} opacity={0.08 + glow * 0.1} length={20} radius={6} color="#ffd6d6" />
        <Particles t={t} count={2000} area={[24, 24, 20]} center={[0, 2, 0]} size={0.07} fall={2} drift={1} seed={95} />
      </ThreeCanvas>
      {t > WAKE - 0.1 && (
        <div style={{ position: "absolute", top: 220, left: 0, right: 0, textAlign: "center", opacity: prog(t, WAKE - 0.1, WAKE + 0.3) * (1 - loopK) }}>
          <div style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: 52, letterSpacing: 14, color: C.ice }}>DESPIERTA</div>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 150, lineHeight: 0.88, background: "linear-gradient(180deg,#ffffff 0%,#cfe2f5 45%,#7f96ad 52%,#e9f3fb 100%)", WebkitBackgroundClip: "text", color: "transparent", filter: `drop-shadow(0 0 26px ${C.red})` }}>THE WINTER SOLDIER</div>
        </div>
      )}
      {/* ventisca que devuelve al inicio (bucle) */}
      {loopK > 0 && (<>
        <AbsoluteFill style={{ background: "#dfe9f5", opacity: Math.sin(loopK * Math.PI) * 0.9 }} />
        <AbsoluteFill style={{ opacity: prog(loopK, 0.45, 1) }}><S1Storm at={t - 65} /></AbsoluteFill>
      </>)}
      {void FONT_DISPLAY}
    </AbsoluteFill>
  );
};
