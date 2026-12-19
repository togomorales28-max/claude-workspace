import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Cam, Env, Fog, LightBeam, LightTower } from "../three/common";
import { Bear, Bison } from "../three/Animals";
import { Burst, Field, Particles, Stadium } from "../three/World";
import { cue } from "../lib/cues";
import { C, FONT_COND, FONT_DISPLAY } from "../lib/theme";
import { easeOutCubic, lerp, prog, shake, useTime } from "../lib/time";
import { Kicker, Reveal } from "../overlays/Text";

/** Posición de cada animal: cámara lenta, se detienen a punto de chocar a los 44 s. */
const approach = (tt: number) => easeOutCubic(prog(tt, 36, 44.2)) * 0.97 + prog(tt, 36, 44.2) * 0.03;
export const bearXAt = (tt: number) => lerp(-28, -6.0, approach(tt));
export const bisonXAt = (tt: number) => lerp(28, 5.4, approach(tt));

/** Estadio nocturno con oso y bisonte. `freeze` congela la acción (escena 7) pero no la cámara. */
export const ClashWorld: React.FC<{ t: number; freeze?: number; cam: { pos: [number, number, number]; look: [number, number, number]; fov: number }; shakeAmp?: number }> = ({ t, freeze, cam, shakeAmp = 0 }) => {
  const at = freeze ?? t;
  const bx = bearXAt(at), sx = bisonXAt(at);
  const slow = 0.55; // cámara lenta: ciclo de carrera ralentizado
  const sh = shake(t, shakeAmp);
  return (
    <ThreeCanvas width={1080} height={1920} camera={{ fov: 40, position: [0, 3, 20] }}>
      <color attach="background" args={["#03050b"]} />
      <Fog color="#060a14" near={30} far={200} />
      <Env intensity={0.4} />
      <Cam pos={[cam.pos[0] + sh.x, cam.pos[1] + sh.y, cam.pos[2]]} look={cam.look} fov={cam.fov} />
      <hemisphereLight args={["#9ab4e6", "#0a1408", 0.45]} />
      <directionalLight position={[0, 40, 25]} intensity={3.2} color="#fff4e2" />
      <directionalLight position={[-30, 10, -10]} intensity={2} color={C.chiOrange} />
      <directionalLight position={[30, 10, -10]} intensity={2.2} color={C.bufBlue} />
      <Field left={C.chiNavyLight} right={C.bufBlue} />
      <Stadium t={t} />
      {[[-70, 55, -55], [70, 55, -55], [-70, 55, 55], [70, 55, 55]].map((p, i) => (
        <group key={i}>
          <LightTower position={p as [number, number, number]} on={1} facing={Math.atan2(-p[0], -p[2])} />
          <LightBeam position={p as [number, number, number]} target={[0, 0, 0]} opacity={0.07} length={95} radius={16} />
        </group>
      ))}
      <group position={[bx, 0, 0]} scale={2.6}><Bear phase={at * slow * 1.6} rim={C.chiOrange} run /></group>
      <group position={[sx, 0, 0]} rotation={[0, Math.PI, 0]} scale={2.6}><Bison phase={at * slow * 1.7 + 0.3} rim={C.bufBlue} run /></group>
      {/* césped y tierra levantados por las zancadas (deterministas) */}
      {[...Array(10)].map((_, i) => { const t0 = 36 + i * 0.8; const k = prog(at, t0, t0 + 1.6); return k > 0 && k < 1 ? (
        <group key={i}>
          <Burst k={k * 0.7} origin={[bearXAt(t0) - 1.5, 0.1, 0]} color="#5f9a3a" count={160} speed={6} size={0.16} seed={300 + i} gravity={6} />
          <Burst k={k * 0.7} origin={[bisonXAt(t0) + 1.5, 0.1, 0]} color="#4c8530" count={160} speed={6} size={0.16} seed={400 + i} gravity={6} />
        </group>) : null; })}
      <Particles t={at} count={1400} area={[60, 18, 30]} center={[0, 6, 0]} color="#cfe0ff" size={0.07} fall={0.25} drift={0.5} additive opacity={0.7} seed={21} />
    </ThreeCanvas>
  );
};

export const S6Clash: React.FC = () => {
  const t = useTime();
  const L = t - 36;
  const bx = bearXAt(t), sx = bisonXAt(t);
  const shot = L < 2 ? 0 : L < 5.2 ? 1 : L < 6 ? 2 : 3;
  const cams: { pos: [number, number, number]; look: [number, number, number]; fov: number }[] = [
    { pos: [sx - 7, 2.6, 17], look: [sx - 1.5, 3.6, 0], fov: 40 },                            // bisonte (Buffalo, división)
    { pos: [bx + 7 + (L - 2) * 0.3, 2.4, 17], look: [bx + 1.5, 3.6, 0], fov: 40 },          // oso (Chicago, racha)
    { pos: [lerp(-6, 6, (L - 5.2) / 0.8), 30, 32], look: [0, 0, 0], fov: 40 },             // general del estadio
    { pos: [0, 0.8, lerp(18, 14, (L - 6) / 2)], look: [0, 4.4, 0], fov: 50 },              // contrapicado central
  ];
  return (
    <AbsoluteFill>
      <ClashWorld t={t} cam={cams[shot]} shakeAmp={shot === 3 ? 0.05 + prog(L, 6, 8) * 0.12 : 0.03} />
      <Reveal t={t} a={cue("s6", "Uno")} b={cue("s6", "El") - 0.1} style={{ top: 230, left: 60, right: 60 }}>
        <TeamGoal name="BUFFALO" goal="GANA Y CONQUISTA EL AFC ESTE" c1={C.bufBlue} c2={C.bufRed} />
      </Reveal>
      <Reveal t={t} a={cue("s6", "El")} b={cue("s6", "Pero") - 0.1} style={{ top: 230, left: 60, right: 60 }} dir={-1}>
        <TeamGoal name="CHICAGO" goal="RACHA DE 8 + BOLETO A PLAYOFFS" c1={C.chiNavyLight} c2={C.chiOrange} />
      </Reveal>
      <Reveal t={t} a={cue("s6", "Pero")} b={44.0} style={{ top: 230, left: 0, right: 0, textAlign: "center" }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 190, color: "#fff", lineHeight: 0.85, textShadow: "0 0 50px rgba(0,0,0,0.9)" }}>SOLO <span style={{ color: C.yellow }}>UNO</span></div>
        <Kicker>se lleva la victoria</Kicker>
      </Reveal>
    </AbsoluteFill>
  );
};

const TeamGoal: React.FC<{ name: string; goal: string; c1: string; c2: string }> = ({ name, goal, c1, c2 }) => (
  <div style={{ background: `linear-gradient(100deg, ${c1}ee, ${c1}aa 70%, ${c2}cc)`, borderLeft: `16px solid ${c2}`, padding: "18px 34px 10px", boxShadow: "0 20px 60px rgba(0,0,0,0.6)" }}>
    <div style={{ fontFamily: FONT_DISPLAY, fontSize: 150, color: "#fff", lineHeight: 0.85 }}>{name}</div>
    <div style={{ fontFamily: FONT_COND, fontWeight: 800, fontStyle: "italic", fontSize: 58, color: C.yellow }}>{goal}</div>
  </div>
);
