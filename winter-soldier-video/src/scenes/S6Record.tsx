import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Cam, Env, Fog, LightBeam } from "../three/common";
import { Burst, Particles } from "../three/World";
import { frozenMetal, iceMaterial } from "../three/ice";
import { Text3D } from "../three/Text3D";
import { textTexture } from "../three/textures";
import { C, FONT_COND, FONT_DISPLAY } from "../lib/theme";
import { cue } from "../lib/cues";
import { easeInExpo, easeOutBack, easeOutExpo, lerp, prog, rng, shake, useTime } from "../lib/time";
import { Kicker, Reveal } from "../overlays/Text";

/** Bloque de hielo con la estadística grabada; cae y se clava con impacto. */
const Slab: React.FC<{ label: string; y: number; t0: number; t: number; seed: number }> = ({ label, y, t0, t, seed }) => {
  const tex = textTexture("slab" + label, 1024, 300, (g) => {
    g.clearRect(0, 0, 1024, 300);
    g.font = "220px Bebas"; g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = "#7CC8FF"; g.shadowBlur = 30; g.fillStyle = "#ffffff"; g.fillText(label, 512, 165);
  });
  const cracks = useMemo(() => { const r = rng(seed); return [...Array(14)].map(() => ({ x: (r() - 0.5) * 6.4, y: (r() - 0.5) * 1.4, a: r() * 3, l: 0.3 + r() * 0.8 })); }, [seed]);
  const k = prog(t, t0 - 0.35, t0);
  const fallY = lerp(12, y, easeInExpo(k));
  const settle = t > t0 ? Math.sin((t - t0) * 30) * 0.06 * Math.exp(-(t - t0) * 8) : 0;
  if (t < t0 - 0.35) return null;
  return (
    <group position={[0, fallY + settle, 0]} rotation={[0, (y - 1) * 0.05, 0]}>
      <mesh material={iceMaterial("#cde8ff", 0.78)}><boxGeometry args={[7.2, 1.9, 0.9]} /></mesh>
      <mesh position={[0, 0, 0.46]}><planeGeometry args={[6.8, 2]} /><meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} /></mesh>
      {t > t0 && cracks.map((c, i) => (<mesh key={i} position={[c.x, c.y, 0.47]} rotation={[0, 0, c.a]}><planeGeometry args={[c.l * Math.min(1, (t - t0) * 6), 0.025]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.8} /></mesh>))}
      {t > t0 && <Burst k={prog(t, t0, t0 + 1.2)} origin={[0, -0.9, 0.5]} color="#e8f6ff" count={300} speed={7} size={0.12} seed={seed} gravity={7} />}
    </group>
  );
};

export const S6Record: React.FC = () => {
  const t = useTime();
  const P = cue("s6", "pase"), R = cue("s6", "carrera"), Rc = cue("s6", "recepción");
  const hits = [P, R, Rc];
  const last = hits.filter((h) => t >= h).pop();
  const sh = shake(t, last ? 0.18 * Math.exp(-(t - last) * 6) : 0);
  const L = t - 50.6;
  return (
    <AbsoluteFill>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 42, position: [0, 0, 16] }}>
        <color attach="background" args={["#030915"]} />
        <Fog color="#071224" near={10} far={40} />
        <Env intensity={1.4} />
        <Cam pos={[lerp(-1.5, 1.5, L / 9.4) + sh.x, 0.6 + sh.y, lerp(21, 19.5, L / 9.4)]} look={[0, -0.3, 0]} fov={42} />
        <spotLight position={[0, 10, 8]} intensity={220} angle={0.6} penumbra={0.8} color="#eaf4ff" />
        <pointLight position={[-6, -2, 4]} intensity={40} color={C.red} />
        <pointLight position={[6, 2, 4]} intensity={40} color={C.iceGlow} />
        {/* "#1" de metal congelado mientras la voz presenta el récord; sale despedido con el primer bloque */}
        {t < P + 0.6 && (
          <group position={[0, lerp(1.4, 12, easeInExpo(prog(t, P - 0.5, P + 0.4))), lerp(0, -4, prog(t, 50.6, P))]} rotation={[0, Math.sin(t * 0.8) * 0.5, 0]} scale={easeOutBack(prog(t, 50.7, 51.4))}>
            <Text3D text="#1" size={4.2} depth={0.9} material={frozenMetal("#eaf2f9")} />
          </group>
        )}
        <Slab label="PASSING TD" y={3.6} t0={P} t={t} seed={61} />
        <Slab label="RUSHING TD" y={1.4} t0={R} t={t} seed={62} />
        <Slab label="RECEIVING TD" y={-0.8} t0={Rc} t={t} seed={63} />
        <mesh position={[0, -2.2, 0]} material={iceMaterial("#a9cdea", 0.7)}><boxGeometry args={[10, 0.4, 3]} /></mesh>
        <LightBeam position={[0, 14, 2]} target={[0, -3, 0]} opacity={0.1} length={18} radius={6} color="#d6ebff" />
        <Particles t={t} count={1500} area={[20, 18, 10]} center={[0, 0, 2]} size={0.06} fall={1.2} drift={0.6} seed={65} />
      </ThreeCanvas>
      <Reveal t={t} a={50.75} b={59.95} style={{ top: 160, left: 0, right: 0, textAlign: "center" }}>
        <Kicker bg={C.red} color="#fff">Primer quarterback de la historia</Kicker>
      </Reveal>
      <Reveal t={t} a={51.0} b={59.95} style={{ top: 230, left: 0, right: 0, textAlign: "center" }}>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 92, color: "#fff", lineHeight: 0.95 }}>3 TIPOS DE TD · <span style={{ color: C.yellow }}>1 PARTIDO</span></div>
      </Reveal>
      {t > Rc + 0.6 && (
        <div style={{ position: "absolute", top: 1470, left: 0, right: 0, textAlign: "center", transform: `scale(${easeOutBack(prog(t, Rc + 0.6, Rc + 0.95))})` }}>
          <span style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: 42, letterSpacing: 4, color: C.ink, background: "linear-gradient(180deg,#fff,#c9d3de)", padding: "6px 22px 0" }}>BILLS 35-10 49ERS · 1/12/2024</span>
        </div>
      )}
      {void easeOutExpo}
    </AbsoluteFill>
  );
};
