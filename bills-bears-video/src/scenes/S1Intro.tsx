import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Ball } from "../three/Ball";
import { Helmet } from "../three/Helmet";
import { Cam, Env, Fog, LightBeam, LightTower } from "../three/common";
import { Field } from "../three/World";
import { C, FONT_COND, FONT_DISPLAY } from "../lib/theme";
import { easeInOutCubic, easeOutBack, easeOutExpo, lerp, prog, shake, useTime } from "../lib/time";
import { Reveal, Kicker } from "../overlays/Text";
import { cue } from "../lib/cues";

/** Rotación del balón en función del tiempo: se reutiliza al final para cerrar el bucle. */
export const ballRot = (t: number): [number, number, number] => [0.25 + t * 0.18, 0.4 + t * 0.85, 0.32];

export const S1Intro: React.FC<{ at?: number }> = ({ at }) => {
  const now = useTime();
  const t = at ?? now;
  const banks = [1.0, 1.16, 1.32, 1.48].map((a) => (t >= a ? 1 : 0) * (0.7 + 0.3 * prog(t, a, a + 0.3)));
  const lights = banks.reduce((a, b) => a + b, 0) / 4;
  const hk = easeOutExpo(prog(t, 1.85, 2.6));
  const pull = easeInOutCubic(prog(t, 1.6, 3.0));
  const HIT = cue("s1", "2") - 0.02; // golpe de bajo tras la pausa de "Super Bowl..."
  const punch = easeOutExpo(prog(t, HIT, HIT + 0.45));
  const sh = shake(t, 0.06 * (1 - prog(t, HIT, HIT + 0.65)) * (t > HIT ? 1 : 0));
  const camZ = lerp(5.0, 9.2, pull) - punch * 1.4;
  const ballY = lerp(0, 1.35, pull);
  return (
    <AbsoluteFill>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 40, position: [0, 0, 5] }}>
        <color attach="background" args={["#020306"]} />
        <Fog color="#05070c" near={18} far={140} />
        <Env intensity={0.04 + lights * 0.75} />
        <Cam pos={[sh.x, 0.1 + pull * 0.9 + sh.y, camZ]} look={[0, ballY * 0.45, 0]} fov={38} />
        <spotLight position={[-3, 3, -2]} intensity={60} angle={0.6} penumbra={1} color="#7fb2ff" />
        <spotLight position={[3, 1, 3]} intensity={18} angle={0.5} penumbra={1} color="#ffb070" />
        <ambientLight intensity={lights * 0.35} />
        <directionalLight position={[6, 14, 8]} intensity={lights * 3.2} color="#fff4e0" />
        <directionalLight position={[-8, 6, -6]} intensity={lights * 2} color="#9cc4ff" />
        <Ball rotation={ballRot(t)} position={[0, ballY, 0]} scale={lerp(1, 0.62, pull)} />
        <group position={[0, -3.2, -6]}>
          <Field />
        </group>
        {[[-30, 13, -60], [-11, 16, -70], [11, 16, -70], [30, 13, -60]].map((p, i) => (
          <group key={i}>
            <LightTower position={p as [number, number, number]} on={banks[i]} />
            {banks[i] > 0 && <LightBeam position={p as [number, number, number]} target={[0, -3, -6]} opacity={0.06 * banks[i]} length={80} radius={12} />}
          </group>
        ))}
        {hk > 0 && (<>
          <Helmet shell={C.bufBlue} stripe={C.bufRed} mask="#f2f4f8" position={[lerp(-6, -1.3, hk), -0.1, 0.6]} rotation={[0.08, Math.PI / 2 - 0.5, 0]} scale={0.78} />
          <Helmet shell={C.chiNavyLight} stripe={C.chiOrange} mask="#e9eef6" position={[lerp(6, 1.3, hk), -0.1, 0.6]} rotation={[0.08, -Math.PI / 2 + 0.5, 0]} scale={0.78} />
        </>)}
      </ThreeCanvas>
      <Reveal t={t} a={0.35} b={3.95} style={{ top: 190, left: 0, right: 0, textAlign: "center" }}>
        <Kicker>Sáb 19 dic · Semana 15</Kicker>
      </Reveal>
      {t > 2.2 && (
        <div style={{ position: "absolute", top: 290, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 30, alignItems: "center", opacity: prog(t, 2.2, 2.5) }}>
          <span style={{ fontFamily: FONT_DISPLAY, fontSize: 120, color: "#fff", textShadow: `0 0 40px ${C.bufBlue}`, transform: `translateX(${(1 - easeOutExpo(prog(t, 2.2, 2.7))) * -200}px)` }}>BUFFALO</span>
          <span style={{ fontFamily: FONT_COND, fontWeight: 800, fontStyle: "italic", fontSize: 64, color: C.yellow, transform: `scale(${easeOutBack(prog(t, 2.5, 2.8))})` }}>VS</span>
          <span style={{ fontFamily: FONT_DISPLAY, fontSize: 120, color: "#fff", textShadow: `0 0 40px ${C.chiOrange}`, transform: `translateX(${(1 - easeOutExpo(prog(t, 2.2, 2.7))) * 200}px)` }}>CHICAGO</span>
        </div>
      )}
    </AbsoluteFill>
  );
};
