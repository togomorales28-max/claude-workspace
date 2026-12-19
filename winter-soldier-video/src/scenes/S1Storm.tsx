import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Cam, Env, Fog, LightBeam, LightTower } from "../three/common";
import { Helmet } from "../three/Helmet";
import { Field, Particles, Stadium } from "../three/World";
import { frostTexture } from "../three/ice";
import { C, FONT_COND, FONT_DISPLAY } from "../lib/theme";
import { cue } from "../lib/cues";
import { easeInOutCubic, easeOutExpo, lerp, prog, shake, useTime } from "../lib/time";
import { Kicker, Reveal } from "../overlays/Text";

/** Ventisca nocturna en el estadio: se reutiliza al final (t negativo) para cerrar el bucle. */
export const StormWorld: React.FC<{ t: number; helmet: number; lights: number[]; cam: { pos: [number, number, number]; look: [number, number, number]; fov: number } }> = ({ t, helmet, lights, cam }) => {
  const on = lights.reduce((a, b) => a + b, 0) / lights.length;
  return (
    <ThreeCanvas width={1080} height={1920} camera={{ fov: 40, position: [0, 3, 14] }}>
      <color attach="background" args={["#03070f"]} />
      <Fog color="#0b1626" near={6} far={lerp(40, 90, on)} />
      <Env intensity={0.03 + on * 0.6} />
      <Cam pos={cam.pos} look={cam.look} fov={cam.fov} />
      <hemisphereLight args={["#9cc0ff", "#0a1020", 0.15 + on * 0.35]} />
      <spotLight position={[-4, 6, 6]} intensity={40 + on * 60} angle={0.5} penumbra={1} color="#bfe0ff" />
      <spotLight position={[5, 3, -4]} intensity={50} angle={0.6} penumbra={1} color={C.red} />
      <directionalLight position={[0, 30, -40]} intensity={on * 2.4} color="#e6f0ff" />
      <group position={[0, -2.4, 0]}>
        <Field left={C.navy} right={C.red} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}><planeGeometry args={[170, 100]} /><meshStandardMaterial color="#e4edf8" transparent opacity={0.72} roughness={0.8} /></mesh>
        <group position={[0, 0, -30]}><Stadium t={t} flash={0.4} count={5000} /></group>
      </group>
      {[[-40, 30, -90], [-14, 34, -100], [14, 34, -100], [40, 30, -90]].map((p, i) => (
        <group key={i}>
          <LightTower position={p as [number, number, number]} on={lights[i]} />
          {lights[i] > 0 && <LightBeam position={p as [number, number, number]} target={[0, -2, 0]} opacity={0.08 * lights[i]} length={110} radius={18} />}
        </group>
      ))}
      {helmet > 0 && (
        <Helmet shell="#dfe6ee" stripe={C.red} mask="#0A1730" number="17" numberColor="#1f5fd0" frost={frostTexture()} position={[0, lerp(-1.2, -0.25, helmet), 0]} rotation={[0.05, -1.0 + t * 0.1, 0]} scale={1.0} />
      )}
      {/* nieve volumétrica: tres capas a distintas profundidades */}
      <Particles t={t} count={4000} area={[60, 30, 60]} center={[0, 8, -10]} size={0.16} fall={3.0} drift={1.4} seed={1} />
      <Particles t={t} count={1500} area={[14, 12, 10]} center={[0, 2, 3]} size={0.07} fall={2.2} drift={0.9} seed={2} />
      <Particles t={t} count={250} area={[6, 8, 3]} center={[0, 1, 7.5]} size={0.22} fall={2.6} drift={0.6} seed={3} opacity={0.6} />
    </ThreeCanvas>
  );
};

export const S1Storm: React.FC<{ at?: number }> = ({ at }) => {
  const now = useTime();
  const t = at ?? now;
  const lights = [0.9, 1.05, 1.2, 1.35].map((a) => (t >= a ? 1 : 0) * (0.75 + 0.25 * Math.abs(Math.sin(t * 40 + a * 9))) * (t >= a ? 1 : 0));
  const helmet = easeOutExpo(prog(t, 1.6, 2.6));
  const push = easeInOutCubic(prog(t, 0, 6));
  const sh = shake(t, 0.02);
  const title = at === undefined ? cue("s1", "Soldado") : 99;
  return (
    <AbsoluteFill>
      <StormWorld t={t} helmet={helmet} lights={lights} cam={{ pos: [lerp(1.6, -1.2, push) + sh.x, 0.9 + sh.y, lerp(10.5, 7.2, push)], look: [0, 0.5, 0], fov: 38 }} />
      {at === undefined && (<>
        <Reveal t={t} a={0.3} b={5.95} style={{ top: 160, left: 0, right: 0, textAlign: "center" }}>
          <Kicker bg={C.red} color="#fff">Curiosidades NFL</Kicker>
        </Reveal>
        {t > title - 0.1 && (
          <div style={{ position: "absolute", top: 260, left: 0, right: 0, textAlign: "center", opacity: prog(t, title - 0.1, title + 0.2) * (1 - prog(t, 5.75, 6)) }}>
            <div style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: 52, letterSpacing: 14, color: C.ice }}>EL SOLDADO</div>
            <div style={{ fontFamily: FONT_DISPLAY, fontSize: 190, lineHeight: 0.85, letterSpacing: 4, background: "linear-gradient(180deg,#ffffff 0%,#cfe2f5 45%,#7f96ad 52%,#e9f3fb 100%)", WebkitBackgroundClip: "text", color: "transparent", filter: "drop-shadow(0 0 24px rgba(124,200,255,0.55))", transform: `scale(${0.9 + 0.1 * easeOutExpo(prog(t, title, title + 0.6))})` }}>DEL INVIERNO</div>
          </div>
        )}
      </>)}
    </AbsoluteFill>
  );
};
