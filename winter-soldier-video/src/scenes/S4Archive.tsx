import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Cam, Env, Fog, LightBeam } from "../three/common";
import { Text3D } from "../three/Text3D";
import { Particles } from "../three/World";
import { frozenMetal, iceMaterial } from "../three/ice";
import { C, FONT_COND, FONT_DISPLAY } from "../lib/theme";
import { cue } from "../lib/cues";
import { easeInOutCubic, easeOutBack, easeOutExpo, lerp, prog, rng, useTime } from "../lib/time";

/** Cristales de hielo que crecen sobre las letras. */
const Crystals: React.FC<{ k: number }> = ({ k }) => {
  const data = useMemo(() => { const r = rng(71); return [...Array(60)].map(() => ({ p: [(r() - 0.5) * 7.4, (r() - 0.5) * 3.2 - 0.2, 0.25 + r() * 0.15] as [number, number, number], rot: [r() * 3, r() * 3, r() * 3] as [number, number, number], s: 0.05 + r() * 0.16, d: r() * 0.6 })); }, []);
  const mat = iceMaterial("#e6f5ff", 0.9);
  return (<>{data.map((c, i) => { const g = easeOutBack(prog(k, c.d, c.d + 0.4)); return g > 0 ? (
    <mesh key={i} position={c.p} rotation={c.rot} scale={[c.s * g, c.s * g * 2.4, c.s * g]} material={mat}><octahedronGeometry args={[1, 0]} /></mesh>) : null; })}</>);
};

export const S4Archive: React.FC = () => {
  const t = useTime();
  const L = t - 26.6;
  const NAME = cue("s4", "Films") - 0.1;
  const reveal = easeOutExpo(prog(t, NAME, NAME + 0.9));
  const frost = prog(t, NAME + 0.4, NAME + 3.5);
  const orbit = easeInOutCubic(prog(L, 0, 10.6));
  const archive = 1 - prog(L, 0, 0.9); // destello de archivo al entrar
  return (
    <AbsoluteFill style={{ background: "#03060d" }}>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 40, position: [0, 0, 12] }}>
        <color attach="background" args={["#03060d"]} />
        <Fog color="#06101f" near={16} far={45} />
        <Env intensity={1.3} />
        <Cam pos={[lerp(-4, 4, orbit), lerp(-1.5, 1.0, orbit), lerp(23, 20, orbit)]} look={[0, -0.3, 0]} fov={40} />
        <spotLight position={[-4, 6, 6]} intensity={200} angle={0.5} penumbra={0.9} color="#e8f4ff" />
        <spotLight position={[5, -3, 4]} intensity={120} angle={0.6} penumbra={1} color={C.red} />
        <pointLight position={[0, 0, 3]} intensity={10 * reveal} color={C.iceGlow} />
        <group position={[0, lerp(-6, 0, reveal), 0]} rotation={[lerp(-0.6, 0, reveal), 0, 0]} scale={lerp(0.6, 1, reveal)}>
          <Text3D text="THE WINTER" size={1.25} depth={0.45} material={frozenMetal()} position={[0, 0.85, 0]} />
          <Text3D text="SOLDIER" size={1.9} depth={0.55} material={frozenMetal("#f0f6fb")} position={[0, -1.15, 0]} />
          <Crystals k={frost} />
        </group>
        {/* plataforma de hielo */}
        <mesh position={[0, -3.2, -0.5]} material={iceMaterial("#bfe0ff", 0.6)}><cylinderGeometry args={[4.6, 5.2, 0.4, 6]} /></mesh>
        <LightBeam position={[0, 12, 0]} target={[0, -3, 0]} opacity={0.12} length={16} radius={5} color="#d6ebff" />
        <Particles t={t} count={1800} area={[16, 16, 12]} center={[0, 0, 0]} size={0.05} fall={0.6} drift={0.5} seed={41} />
        <Particles t={t} count={300} area={[10, 10, 6]} center={[0, 0, 0]} size={0.08} fall={0.2} drift={0.3} seed={42} additive opacity={0.7} color="#9fd3ff" />
      </ThreeCanvas>
      <ArchiveHud t={t} archive={archive} NAME={NAME} />
    </AbsoluteFill>
  );
};

const ArchiveHud: React.FC<{ t: number; archive: number; NAME: number }> = ({ t, archive, NAME }) => {
  const tags = [["FUERZA", cue("s4", "fuerza")], ["BRAZO", cue("s4", "brazo")], ["INVIERNOS DE BUFFALO", cue("s4", "inviernos")]] as const;
  const MARVEL = cue("s4", "Marvel");
  return (
    <>
      {/* marco de archivo: perforaciones de película + sello */}
      <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: 46, background: "repeating-linear-gradient(180deg, #000 0 26px, rgba(220,230,240,0.25) 26px 52px)", opacity: 0.8 }} />
      <div style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: 46, background: "repeating-linear-gradient(180deg, #000 0 26px, rgba(220,230,240,0.25) 26px 52px)", opacity: 0.8 }} />
      <div style={{ position: "absolute", top: 160, left: 90, transform: `rotate(-3deg) scale(${easeOutBack(prog(t, 26.8, 27.2))})`, border: `5px solid ${C.red}`, color: C.red, padding: "8px 22px 2px", fontFamily: FONT_COND, fontWeight: 800, fontSize: 52, letterSpacing: 8 }}>ARCHIVO · NFL FILMS</div>
      <div style={{ position: "absolute", top: 250, left: 90, fontFamily: FONT_COND, fontWeight: 700, fontSize: 40, letterSpacing: 5, color: C.silver, opacity: prog(t, 27.1, 27.5) }}>EXPEDIENTE: APODO DEL QB #17</div>
      {t > MARVEL - 0.1 && (
        <div style={{ position: "absolute", top: 1010, left: 0, right: 0, textAlign: "center", opacity: prog(t, MARVEL - 0.1, MARVEL + 0.2) * (1 - prog(t, 36.9, 37.2)) }}>
          <span style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: 40, letterSpacing: 4, color: "#fff", background: "rgba(10,23,48,0.85)", padding: "6px 18px 0", border: "1px solid rgba(191,230,255,0.4)" }}>INSPIRADO EN UN PERSONAJE DE CÓMIC</span>
        </div>
      )}
      <div style={{ position: "absolute", top: 1090, left: 60, right: 60, display: "flex", flexWrap: "wrap", gap: 18, justifyContent: "center" }}>
        {tags.map(([label, a]) => { const k = easeOutBack(prog(t, a, a + 0.35)); return t >= a ? (
          <span key={label} style={{ transform: `scale(${k})`, fontFamily: FONT_DISPLAY, fontSize: 64, color: C.ink, background: `linear-gradient(180deg,#ffffff,#c9d3de)`, padding: "6px 22px 0", boxShadow: `0 0 30px ${C.iceGlow}88` }}>{label}</span>) : null; })}
      </div>
      {/* destello sepia de archivo al entrar */}
      {archive > 0 && <AbsoluteFill style={{ background: "radial-gradient(circle, rgba(255,240,210,0.9), rgba(120,90,50,0.6))", opacity: archive, mixBlendMode: "screen" }} />}
      {void NAME}
    </>
  );
};
