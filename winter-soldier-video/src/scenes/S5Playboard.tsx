import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Cam, Env, Fog } from "../three/common";
import { Ball } from "../three/Ball";
import { Label3D } from "../three/Label3D";
import { Particles, Burst } from "../three/World";
import { textTexture } from "../three/textures";
import { C, FONT_COND, FONT_DISPLAY } from "../lib/theme";
import { cue } from "../lib/cues";
import { easeInOutCubic, easeOutBack, easeOutCubic, easeOutExpo, lerp, prog, rng, shake, useTime } from "../lib/time";
import { Kicker, Reveal } from "../overlays/Text";

type V2 = [number, number]; // [x, z] en yardas. Gol en z=0, ataque hacia -z.
const mix = (a: V2, b: V2, k: number): V2 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

/** Pizarra: fondo de pizarra, líneas de yarda en tiza, zona de anotación. */
const Board: React.FC = () => {
  const tex = useMemo(() => textTexture("board", 2048, 2048, (g) => {
    const px = 2048 / 40; // 40 yardas de ancho visibles × 40 de largo (z -12..28)
    g.fillStyle = "#0b1a2c"; g.fillRect(0, 0, 2048, 2048);
    const r = rng(91); for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.03})`; g.fillRect(r() * 2048, r() * 2048, 3, 3); }
    const zy = (z: number) => (z + 12) * px;
    g.fillStyle = "rgba(213,10,10,0.25)"; g.fillRect(0, zy(-10), 2048, 10 * px);
    g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 4;
    for (let i = -40; i < 40; i++) { g.beginPath(); g.moveTo(i * px * 1.2, zy(-10)); g.lineTo(i * px * 1.2 + 10 * px, zy(0)); g.stroke(); }
    g.fillStyle = "rgba(240,245,255,0.85)";
    g.fillRect(0, zy(0) - 6, 2048, 12); g.fillRect(0, zy(-10) - 4, 2048, 8);
    g.font = `${4 * px}px Bebas`; g.textAlign = "center"; g.fillStyle = "rgba(255,255,255,0.28)"; g.fillText("END ZONE", 1024, zy(-3.5));
    g.fillStyle = "rgba(240,245,255,0.55)";
    for (let z = 5; z <= 25; z += 5) { g.fillRect(0, zy(z) - 3, 2048, 6); g.font = `${2.4 * px}px Bebas`; g.fillText(String(z), 4 * px, zy(z) + 0.9 * px); g.fillText(String(z), 2048 - 4 * px, zy(z) + 0.9 * px); }
    for (let z = 1; z < 28; z++) if (z % 5) { g.fillRect(1024 - 6.2 * px, zy(z) - 2, 0.8 * px, 4); g.fillRect(1024 + 5.4 * px, zy(z) - 2, 0.8 * px, 4); }
    // banda lateral izquierda (x = -11) y derecha (x = 11)
    g.fillStyle = "rgba(240,245,255,0.9)"; g.fillRect((20 - 11) * px - 7, 0, 14, 2048); g.fillRect((20 + 11) * px - 7, 0, 14, 2048);
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, 0, (20 - 11) * px - 7, 2048); g.fillRect((20 + 11) * px + 7, 0, 2048, 2048);
    g.strokeStyle = "rgba(124,200,255,0.9)"; g.lineWidth = 6; g.setLineDash([24, 16]); g.beginPath(); g.moveTo(0, zy(7)); g.lineTo(2048, zy(7)); g.stroke();
  }), []);
  return (<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 8]}><planeGeometry args={[40, 40]} /><meshStandardMaterial map={tex} roughness={0.95} /></mesh>);
};

/** Ficha de jugador (O ataque / X defensa / número). */
const Token: React.FC<{ p: V2; label: string; off: boolean; glow?: number; numColor?: string }> = ({ p, label, off, glow = 0, numColor }) => {
  const tex = textTexture("tok" + label + off + (numColor ?? ""), 256, 256, (g) => {
    g.fillStyle = off ? "#0A1730" : "#c9d3de"; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill();
    g.strokeStyle = off ? C.red : "#5d6b7a"; g.lineWidth = 22; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke();
    g.fillStyle = numColor ?? (off ? "#fff" : "#0A1730"); g.font = `${label.length > 1 ? 130 : 160}px Bebas`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(label, 128, 140);
  });
  return (
    <group position={[p[0], 0.2, p[1]]}>
      <mesh><cylinderGeometry args={[0.7, 0.7, 0.36, 40]} /><meshPhysicalMaterial color={off ? "#0A1730" : "#c9d3de"} metalness={0.6} roughness={0.3} clearcoat={1} emissive={off ? C.iceGlow : "#000"} emissiveIntensity={glow} /></mesh>
      <mesh position={[0, 0.185, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.7, 40]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </group>
  );
};

/** Trazo de tiza que se dibuja progresivamente (discontinuo opcional). */
const Chalk: React.FC<{ pts: [number, number, number][]; k: number; color: string; dashed?: boolean; width?: number }> = ({ pts, k, color, dashed, width = 0.12 }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 160, width, 6), [pts, width]);
  const n = Math.floor(160 * 6 * 6 * Math.max(0, Math.min(1, k)));
  geo.setDrawRange(0, dashed ? n - (n % 72) : n);
  return <mesh geometry={geo}><meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.95} /></mesh>;
};

/** Pilón naranja de la esquina de la end zone. */
const Pylon: React.FC<{ x: number; z: number; hit: number }> = ({ x, z, hit }) => (
  <group position={[x, 0.55, z]} rotation={[0, 0, -0.35 * hit]}>
    <mesh><boxGeometry args={[0.45, 1.1, 0.45]} /><meshStandardMaterial color={C.orange} emissive={C.orange} emissiveIntensity={0.45 + hit * 1.5} roughness={0.5} /></mesh>
  </group>
);

// Formación ilustrativa: 1ª y gol desde la 7 (línea de golpeo z=7).
const OL: V2[] = [[-2.4, 7.7], [-1.2, 7.7], [0, 7.7], [1.2, 7.7], [2.4, 7.7]];
const DEF0: V2[] = [[-3, 6.2], [-1, 6.2], [1, 6.2], [3, 6.2], [-4.5, 3.8], [0, 3.6], [4.5, 3.8], [-9, 5.6], [9.5, 5.6], [-3.5, 0.8], [4, 0.8]];

export const S5Playboard: React.FC = () => {
  const t = useTime();
  const PASS = cue("s5", "pase"), LAT = cue("s5", "lateral"), DIVE = cue("s5", "zona") - 0.5;
  const SNAP = PASS - 1.1;
  const catchT = PASS + 0.75, latEnd = LAT + 0.45, tdT = DIVE + 0.9;
  // trayectorias
  const qb0: V2 = [0, 12], qbDrop: V2 = [0, 13], qbLat: V2 = [-3.6, 4.2], qbTD: V2 = [-10.4, -0.2];
  const coop0: V2 = [-9, 7.8], coopCatch: V2 = [-4.6, 2.4];
  const qb: V2 = t < SNAP ? qb0 : t < PASS ? mix(qb0, qbDrop, easeOutCubic(prog(t, SNAP, PASS))) : t < LAT ? mix(qbDrop, qbLat, easeInOutCubic(prog(t, PASS + 0.1, LAT))) : t < DIVE ? qbLat : mix(qbLat, qbTD, easeInOutCubic(prog(t, DIVE, tdT)));
  const coop: V2 = t < SNAP ? coop0 : mix(coop0, coopCatch, easeInOutCubic(prog(t, SNAP, catchT)));
  const swarm = easeInOutCubic(prog(t, catchT - 0.2, LAT + 0.2));
  const def = DEF0.map((d, i) => i < 7 || i > 8 ? mix(d, [coopCatch[0] + Math.cos(i) * 1.6, coopCatch[1] + Math.sin(i) * 1.3], swarm * (i < 4 ? 0.6 : 0.9)) : d);
  // balón
  let ball: [number, number, number];
  if (t < PASS) ball = [qb[0], 1.1, qb[1] - 0.3];
  else if (t < catchT) { const k = prog(t, PASS, catchT); const p = mix(qbDrop, coopCatch, k); ball = [p[0], 1.1 + Math.sin(k * Math.PI) * 4, p[1]]; }
  else if (t < LAT) ball = [coop[0] + 0.3, 1.0, coop[1]];
  else if (t < latEnd) { const k = prog(t, LAT, latEnd); const p = mix(coopCatch, qbLat, k); ball = [p[0], 1.0 + Math.sin(k * Math.PI) * 1.2, p[1]]; }
  else ball = [qb[0] + 0.3, 1.0, qb[1] - 0.4];
  const td = t >= tdT;
  // cámara
  const L = t - 37.2;
  const descend = easeInOutCubic(prog(L, 0, 3));
  const follow = easeInOutCubic(prog(t, PASS - 0.5, DIVE));
  const camPos: [number, number, number] = [lerp(0, -6, follow), lerp(34, 15, descend) + follow * 2.5, lerp(40, 24, descend) - follow * 5.5];
  const camLook: [number, number, number] = [lerp(0, -7.2, follow), 0, lerp(6, 1.4, follow)];
  const sh = shake(t, td ? 0.2 * (1 - prog(t, tdT, tdT + 0.7)) : 0);
  return (
    <AbsoluteFill>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 42, position: [0, 30, 36] }}>
        <color attach="background" args={["#040a15"]} />
        <Fog color="#06101f" near={25} far={80} />
        <Env intensity={0.6} />
        <Cam pos={[camPos[0] + sh.x, camPos[1] + sh.y, camPos[2]]} look={camLook} fov={42} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[6, 20, 10]} intensity={2.2} color="#eaf3ff" />
        <pointLight position={[0, 6, -4]} intensity={td ? 60 : 10} color={td ? C.red : C.iceGlow} distance={30} />
        <Board />
        {/* pilones naranjas en las esquinas de la zona de anotación */}
        {[[-11, 0], [-11, -10], [11, 0], [11, -10]].map(([x, z], i) => (<Pylon key={i} x={x} z={z} hit={i === 0 ? (t >= tdT ? 1 - prog(t, tdT, tdT + 1.2) : 0) : 0} />))}
        <group visible={t > 37.8}>
          {OL.map((p, i) => (<Token key={"o" + i} p={p} label="O" off />))}
          <Token p={[3.6, 8.0]} label="O" off />
          <Token p={[9.8, 7.8]} label="O" off />
          <Token p={[1.6, 12]} label="O" off />
          <Token p={qb} label="17" off glow={0.6} numColor="#4d8dff" />
          <Token p={coop} label="O" off glow={t > catchT && t < LAT + 0.3 ? 0.6 : 0} />
          {def.map((p, i) => (<Token key={"d" + i} p={p} label="X" off={false} />))}
          <group position={ball} rotation={[0, t * 2, Math.PI / 2.4]}><Ball scale={0.55} /></group>
          {/* trazos de la jugada */}
          <Chalk pts={[[coop0[0], 0.45, coop0[1]], [-7, 0.45, 5.6], [-5, 0.45, 3.6], [coopCatch[0], 0.45, coopCatch[1]]]} k={prog(t, SNAP, catchT)} color="#ffffff" width={0.09} />
          <Chalk pts={[[qbDrop[0], 1.1, qbDrop[1]], [(qbDrop[0] + coopCatch[0]) / 2, 5, (qbDrop[1] + coopCatch[1]) / 2], [coopCatch[0], 1.1, coopCatch[1]]]} k={prog(t, PASS, catchT)} color={C.yellow} />
          <Chalk pts={[[coopCatch[0], 1.0, coopCatch[1]], [(coopCatch[0] + qbLat[0]) / 2, 2.2, (coopCatch[1] + qbLat[1]) / 2], [qbLat[0], 1.0, qbLat[1]]]} k={prog(t, LAT, latEnd)} color={C.red} dashed />
          <Chalk pts={[[qbLat[0], 0.45, qbLat[1]], [-6.5, 0.45, 3.2], [-9.4, 0.45, 1.2], [qbTD[0], 0.45, qbTD[1]]]} k={prog(t, DIVE, tdT)} color={C.iceGlow} width={0.16} />
          <Label3D text="ALLEN" sub="QB #17" color={C.red} position={[qb[0] + 2.2, 2.6, qb[1]]} scale={1.05} opacity={prog(t, 38.2, 38.6)} />
          <Label3D text="COOPER" sub="RECEPTOR" color={C.silver} position={[coop[0] - 1.2, 2.6, coop[1]]} scale={1.05} opacity={prog(t, SNAP, SNAP + 0.4) * (1 - prog(t, LAT + 0.6, LAT + 1))} />
          {td && <Burst k={prog(t, tdT, tdT + 1.4)} origin={[-11, 0.6, 0]} color="#eaf6ff" count={500} speed={9} size={0.2} seed={77} gravity={5} />}
        </group>
        <Particles t={t} count={2500} area={[40, 30, 40]} center={[0, 14, 8]} size={0.14} fall={2.2} drift={0.9} seed={51} />
      </ThreeCanvas>
      <Reveal t={t} a={37.4} b={50.55} style={{ top: 150, left: 60 }}>
        <Kicker>1 dic 2024 · Bills vs 49ers · Nieve</Kicker>
      </Reveal>
      <Reveal t={t} a={37.7} b={50.55} style={{ top: 220, left: 60 }}>
        <span style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: 36, letterSpacing: 4, color: C.silver }}>1ª Y GOL EN LA 7 · RECREACIÓN ILUSTRATIVA</span>
      </Reveal>
      {[["PASE", PASS, C.yellow], ["LATERAL", LAT, C.red], ["CARRERA", DIVE, C.iceGlow]].map(([label, a, col]) => (
        t >= (a as number) && t < (a as number) + 1.6 ? (
          <div key={label as string} style={{ position: "absolute", top: 300, right: 70, transform: `scale(${easeOutBack(prog(t, a as number, (a as number) + 0.3))})`, opacity: 1 - prog(t, (a as number) + 1.3, (a as number) + 1.6), fontFamily: FONT_DISPLAY, fontSize: 120, color: col as string, textShadow: "0 8px 30px rgba(0,0,0,0.8)" }}>{label as string}</div>) : null
      ))}
      {t >= DIVE + 0.2 && (
        <div style={{ position: "absolute", top: 1480, left: 0, right: 0, textAlign: "center", opacity: prog(t, DIVE + 0.2, DIVE + 0.5) * (1 - prog(t, 50.2, 50.55)), transform: `translateY(${(1 - easeOutCubic(prog(t, DIVE + 0.2, DIVE + 0.6))) * 30}px)` }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 18, background: "rgba(6,14,28,0.85)", border: `3px solid ${C.orange}`, padding: "10px 28px", fontFamily: FONT_DISPLAY, fontSize: 64, color: "#fff", letterSpacing: 2 }}>
            <span style={{ width: 26, height: 52, background: C.orange, boxShadow: `0 0 20px ${C.orange}` }} />SE LANZA AL <span style={{ color: C.orange }}>PILÓN IZQUIERDO</span>
          </span>
        </div>
      )}
      {td && (
        <div style={{ position: "absolute", top: 400, left: 0, right: 0, textAlign: "center", transform: `scale(${easeOutExpo(prog(t, tdT, tdT + 0.4)) * 0.2 + 0.8})`, opacity: prog(t, tdT, tdT + 0.15) }}>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 200, lineHeight: 0.85, background: "linear-gradient(180deg,#fff,#cfe2f5 50%,#7f96ad 52%,#fff)", WebkitBackgroundClip: "text", color: "transparent", filter: `drop-shadow(0 0 30px ${C.red})` }}>TOUCHDOWN</div>
        </div>
      )}
    </AbsoluteFill>
  );
};
