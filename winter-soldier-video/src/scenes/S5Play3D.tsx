import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Cam, Env, Fog } from "../three/common";
import { Ball } from "../three/Ball";
import { Label3D } from "../three/Label3D";
import { Field, Particles, Burst } from "../three/World";
import { LightBeam, LightTower } from "../three/common";
import { textTexture } from "../three/textures";
import { rng } from "../lib/time";
import { Player, KIT_BUF, KIT_SF, Pose } from "../three/Player";
import { C, FONT_COND, FONT_DISPLAY } from "../lib/theme";
import { cue } from "../lib/cues";
import { easeInOutCubic, easeOutBack, easeOutCubic, easeOutExpo, lerp, prog, shake, useTime } from "../lib/time";
import { Kicker, Reveal } from "../overlays/Text";

/**
 * Recreación 3D ilustrativa del 1/12/2024 (Bills 35-10 49ers, nieve):
 * pase de Allen a Cooper, lateral de vuelta y Allen se lanza al pilón izquierdo.
 * Coordenadas de jugada (u, w): u = yardas desde la línea de gol (u<0 dentro de la end zone),
 * w = yardas hacia la IZQUIERDA del ataque (banda izquierda w = 26.65). Mundo: X = G + u, Z = w.
 */
const G = -50;
const SIDE = 26.65;
type K = [number, number, number]; // [tiempo, u, w]
type V = [number, number];

const at = (keys: K[], tau: number): V => {
  if (tau <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 1; i < keys.length; i++) {
    const [t1, u1, w1] = keys[i], [t0, u0, w0] = keys[i - 1];
    if (tau <= t1) { const k = (tau - t0) / Math.max(1e-6, t1 - t0); return [lerp(u0, u1, k), lerp(w0, w1, k)]; }
  }
  const l = keys[keys.length - 1]; return [l[1], l[2]];
};
/** Distancia recorrida hasta tau (para sincronizar la zancada). */
const dist = (keys: K[], tau: number) => {
  let d = 0;
  for (let i = 1; i < keys.length; i++) {
    const [t1, u1, w1] = keys[i], [t0, u0, w0] = keys[i - 1];
    const seg = Math.hypot(u1 - u0, w1 - w0);
    if (tau >= t1) d += seg; else { if (tau > t0) d += seg * (tau - t0) / (t1 - t0); break; }
  }
  return d;
};
/** Posición suavizada (redondea esquinas y aceleraciones como un jugador real). */
const atS = (keys: K[], tau: number): V => {
  let u = 0, w = 0; const o = [-0.14, -0.07, 0, 0.07, 0.14], wt = [1, 2, 3, 2, 1];
  o.forEach((d, i) => { const p = at(keys, tau + d); u += p[0] * wt[i]; w += p[1] * wt[i]; });
  return [u / 9, w / 9];
};
const W = (p: V, y = 0): [number, number, number] => [G + p[0], y, p[1]];

type Actor = { keys: K[]; kit: "buf" | "sf"; num: string; name?: string; crouch?: [number, number]; scale?: number; line?: boolean; tackler?: number };

const Pylon: React.FC<{ u: number; w: number; hit: number }> = ({ u, w, hit }) => (
  <group position={[G + u, 0, w]} rotation={[hit * 0.5, 0, -hit * 0.9]}>
    <mesh position={[0, 0.28, 0]}><boxGeometry args={[0.2, 0.56, 0.2]} /><meshStandardMaterial color={C.orange} emissive={C.orange} emissiveIntensity={0.55 + hit * 1.6} roughness={0.5} /></mesh>
  </group>
);

/** Trazo AR sobre el campo (se dibuja progresivamente). */
const Trace: React.FC<{ pts: [number, number, number][]; k: number; color: string; width?: number; dashed?: boolean }> = ({ pts, k, color, width = 0.09, dashed }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 120, width, 6), [pts, width]);
  const n = Math.floor(120 * 6 * 6 * Math.max(0, Math.min(1, k)));
  geo.setDrawRange(0, dashed ? n - (n % 72) : n);
  return k <= 0 ? null : <mesh geometry={geo}><meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.9} /></mesh>;
};

/** Graderío lejano: cilindro con textura de público puntillista (sin bloques). */
const Stands: React.FC = () => {
  const tex = useMemo(() => {
    const tx = textTexture("crowd", 2048, 512, (g) => {
      g.fillStyle = "#070b14"; g.fillRect(0, 0, 2048, 512);
      const r = rng(303); const pal = ["#1846a3", "#C8102E", "#e8edf3", "#a5141e", "#c9a227", "#2a3140"];
      for (let i = 0; i < 52000; i++) { const y = 40 + r() * 470; g.globalAlpha = 0.25 + r() * 0.5 * (y / 512); g.fillStyle = pal[Math.floor(r() * pal.length)]; g.fillRect(r() * 2048, y, 2 + r() * 2, 3 + r() * 2); }
      g.globalAlpha = 1; g.fillStyle = "rgba(160,200,255,0.9)"; g.fillRect(0, 20, 2048, 6);
      for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.6})`; g.fillRect(r() * 2048, 40 + r() * 470, 2, 2); }
    });
    tx.wrapS = THREE.RepeatWrapping; tx.repeat.set(5, 1); return tx;
  }, []);
  return (
    <mesh position={[G + 20, 14, 0]} scale={[1, 1, 0.62]}>
      <cylinderGeometry args={[95, 70, 30, 96, 1, true]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} toneMapped={false} color="#9aa6b8" />
    </mesh>
  );
};

export const S5Play3D: React.FC = () => {
  const t = useTime();
  const PASS = cue("s5", "pase"), LAT = cue("s5", "lateral");
  const TD = cue("s5", "zona") + 0.4, DIVE = TD - 0.5;
  const SNAP = PASS - 1.1, CATCH = PASS + 0.6, LATEND = LAT + 0.45;
  const RP = TD + 0.3;            // inicio de la repetición
  const RP_HIT = 49.3;            // impacto con el pilón en la repetición
  const R0 = DIVE - 0.5;          // la repetición arranca medio segundo antes del salto
  const RATE = (TD - R0) / (RP_HIT - RP);
  const replay = t >= RP;
  // tiempo de juego (en la repetición, cámara lenta)
  const tau = replay ? R0 + (t - RP) * RATE : t;

  // ---------- coreografía (1ª y gol desde la 9, como en el partido) ----------
  const D0: V = [2.4, 23.9], D1: V = [0.6, 25.9];
  const allenK: K[] = [[SNAP, 14, 5], [SNAP + 0.5, 14.8, 5.4], [PASS, 14.8, 5.4], [PASS + 0.35, 14, 6.5], [LAT - 0.3, 8.6, 19.0], [LAT, 8.0, 19.8], [LATEND, 7.2, 20.6], [LATEND + 0.35, 5.0, 22.2], [DIVE, D0[0], D0[1]], [TD, D1[0], D1[1]], [TD + 0.7, 0.25, 26.3]];
  const coopK: K[] = [[SNAP, 9.5, 21], [SNAP + 0.2, 9.3, 20.8], [CATCH, 8.6, 17.6], [CATCH + 0.6, 7.9, 17.9], [LAT, 7.0, 18.6], [LAT + 0.7, 6.7, 18.7]];
  const LOS = 9, BW = 5;
  const actors: Actor[] = [
    // ataque (Bills)
    ...[-2.4, -1.2, 0, 1.2, 2.4].map((dw, i): Actor => ({ keys: [[SNAP, LOS + 0.65, BW + dw], [SNAP + 0.4, LOS + 0.3, BW + dw * 1.05], [TD + 2, LOS + 0.45, BW + dw * 1.1]], kit: "buf", num: ["74", "64", "60", "66", "71"][i], crouch: [1, 0.55], line: true })),
    { keys: [[SNAP, LOS + 0.7, BW - 3.6], [SNAP + 0.5, LOS + 0.2, BW - 3.3], [TD + 2, LOS, BW - 2.8]], kit: "buf", num: "88", crouch: [0.85, 0.5], line: true },
    { keys: [[SNAP, 14, 3.4], [SNAP + 0.8, 11.4, 2.8], [TD + 2, 10.2, 4]], kit: "buf", num: "26", crouch: [0.35, 0.3] },
    { keys: [[SNAP, LOS + 0.6, 15], [CATCH, 4.5, 13], [TD + 2, 2.2, 13.5]], kit: "buf", num: "11", crouch: [0.3, 0] },
    { keys: [[SNAP, LOS + 0.6, -10], [TD + 2, 3, -6]], kit: "buf", num: "13", crouch: [0.3, 0] },
    // defensa (49ers)
    ...[-1.8, -0.6, 0.6, 1.8].map((dw, i): Actor => ({ keys: [[SNAP, LOS - 0.65, BW + dw], [SNAP + 0.4, LOS - 0.3, BW + dw * 1.05], [TD + 2, LOS - 0.1, BW + dw * 1.2]], kit: "sf", num: ["97", "91", "99", "94"][i], crouch: [1, 0.55], line: true })),
    { keys: [[SNAP, 5.5, 2], [PASS, 6, 3.5], [TD + 2, 6.5, 7]], kit: "sf", num: "54", crouch: [0.3, 0.1] },
    { keys: [[SNAP, 5.5, 8], [PASS, 6.2, 11], [LAT, 5.8, 16.5], [TD + 0.5, 4.0, 21]], kit: "sf", num: "48", crouch: [0.3, 0.1] },
    { keys: [[SNAP, 7.5, -12], [TD + 2, 5.5, -9]], kit: "sf", num: "21", crouch: [0.2, 0] },
    // los tres que rodean a Cooper
    { keys: [[SNAP, 7.5, 22.5], [CATCH, 7.6, 19.4], [LAT, 6.5, 19.3], [LAT + 0.7, 6.3, 19.2]], kit: "sf", num: "27", crouch: [0.3, 0], tackler: 1 },
    { keys: [[SNAP, 5.5, 13], [CATCH, 7.1, 16.5], [LAT, 6.8, 17.7], [LAT + 0.7, 6.5, 17.9]], kit: "sf", num: "50", crouch: [0.3, 0], tackler: 0.5 },
    { keys: [[SNAP, 2.5, 18], [CATCH, 5.7, 18.0], [LAT, 6.2, 18.4], [LAT + 0.7, 6.0, 18.5]], kit: "sf", num: "30", crouch: [0.2, 0], tackler: 0.3 },
  ];
  const chaserK: K[] = [[SNAP, 2.5, 6], [PASS, 4.2, 10], [LAT, 4.8, 15.0], [LATEND, 4.2, 17.8], [DIVE, 2.6, 21.5], [TD, 1.4, 23.7], [TD + 0.6, 1.0, 24.4]];

  const velOf = (keys: K[], tt: number): V => { const a = atS(keys, tt - 0.05), b = atS(keys, tt + 0.05); return [(b[0] - a[0]) / 0.1, (b[1] - a[1]) / 0.1]; };
  const headingOf = (keys: K[], tt: number, def: number) => { const v = velOf(keys, tt); const sp = Math.hypot(v[0], v[1]); return sp > 0.9 ? Math.atan2(v[0], v[1]) : def; };
  const runPose = (keys: K[], tt: number, crouch = 0): Pose => { const v = velOf(keys, tt); const sp = Math.hypot(v[0], v[1]); return { phase: dist(keys, tt) * 2.3, amp: Math.min(1, sp / 6.5), crouch, dive: 0, t: tt }; };
  const OFF = -Math.PI / 2, DEF = Math.PI / 2;

  // Allen
  const allen = atS(allenK, tau);
  const diveK = easeOutCubic(prog(tau, DIVE, TD));
  const diveDir = Math.atan2(D1[0] - D0[0], D1[1] - D0[1]);
  const toCoop = Math.atan2(at(coopK, CATCH)[0] - allen[0], at(coopK, CATCH)[1] - allen[1]);
  const throwA = tau < PASS - 0.45 || tau > PASS + 0.7 ? undefined
    : tau < PASS - 0.08 ? 2.6 * easeInOutCubic(prog(tau, PASS - 0.45, PASS - 0.08))
    : tau < PASS + 0.05 ? lerp(2.6, 4.1, prog(tau, PASS - 0.08, PASS + 0.05))
    : tau < PASS + 0.35 ? lerp(4.1, 5.5, easeOutCubic(prog(tau, PASS + 0.05, PASS + 0.35)))
    : lerp(5.5, Math.PI * 2, prog(tau, PASS + 0.35, PASS + 0.7));
  const allenHead = tau >= DIVE ? diveDir : tau > PASS - 0.6 && tau < PASS + 0.3 ? toCoop : headingOf(allenK, tau, OFF);
  const allenPose: Pose = tau >= DIVE ? { phase: 0, amp: 0, crouch: 0, dive: Math.min(1, diveK * 1.15), t: tau }
    : { ...runPose(allenK, tau), throwA, armsUp: Math.max(0, 1 - Math.abs(tau - LATEND + 0.05) / 0.22) * 0.9 };
  const allenY = tau >= DIVE ? -0.5 * diveK + Math.sin(Math.PI * Math.min(1, diveK)) * 0.42 : 0;
  // Cooper
  const coop = atS(coopK, tau);
  const coopFall = easeInOutCubic(prog(tau, LAT + 0.12, LAT + 0.85));
  const coopPose: Pose = { ...runPose(coopK, tau), armsUp: Math.max(Math.max(0, 1 - Math.abs(tau - CATCH + 0.08) / 0.28), Math.max(0, 1 - Math.abs(tau - LAT) / 0.18) * 0.7), fall: coopFall };
  // perseguidor que llega tarde
  const chaser = atS(chaserK, tau);
  const chDive = easeOutCubic(prog(tau, DIVE + 0.15, TD + 0.3));

  // balón
  const fwd = (h: number, d: number): V => [Math.sin(h) * d, Math.cos(h) * d];
  let ball: [number, number, number];
  const center: V = [LOS + 0.4, BW];
  const aP = at(allenK, PASS), cC = at(coopK, CATCH), cL = at(coopK, LAT), aL = at(allenK, LATEND);
  if (tau < SNAP) ball = W(center, 0.2);
  else if (tau < SNAP + 0.35) { const k = prog(tau, SNAP, SNAP + 0.35); const p: V = [lerp(center[0], allen[0], k), lerp(center[1], allen[1], k)]; ball = W(p, 0.2 + Math.sin(k * Math.PI) * 0.5 + k * 1.15); }
  else if (tau < PASS - 0.45) { const f = fwd(allenHead, 0.3); ball = W([allen[0] + f[0], allen[1] + f[1]], 1.4); }
  else if (tau < PASS) { const k = prog(tau, PASS - 0.45, PASS); const f = fwd(allenHead, lerp(0.3, -0.25, Math.min(1, k * 1.6))); ball = W([allen[0] + f[0], allen[1] + f[1]], lerp(1.4, 2.25, Math.min(1, k * 1.4))); }
  else if (tau < CATCH) { const k = prog(tau, PASS, CATCH); ball = W([lerp(aP[0], cC[0], k), lerp(aP[1], cC[1], k)], lerp(2.25, 1.55, k) + Math.sin(k * Math.PI) * 1.8); }
  else if (tau < LAT) { const f = fwd(headingOf(coopK, tau, OFF), 0.3); ball = W([coop[0] + f[0], coop[1] + f[1]], 1.3); }
  else if (tau < LATEND) { const k = prog(tau, LAT, LATEND); ball = W([lerp(cL[0], aL[0], k), lerp(cL[1], aL[1], k)], 1.2 + Math.sin(k * Math.PI) * 0.7); }
  else if (tau < DIVE) { const f = fwd(allenHead, 0.28); ball = W([allen[0] + f[0], allen[1] + f[1]], 1.3); }
  else { const reach = lerp(0.3, 1.0, Math.min(1, diveK * 1.2)); const f = fwd(diveDir, reach); ball = W([allen[0] + f[0], allen[1] + f[1]], lerp(1.3, 0.5, diveK) + Math.sin(Math.PI * Math.min(1, diveK)) * 0.4); }
  const td = tau >= TD;
  const pylonHit = easeOutCubic(prog(tau, TD, TD + 0.5));

  // ---------- cámaras ----------
  const PY: [number, number, number] = [G, 0.4, SIDE];
  let pos: [number, number, number], look: [number, number, number], fov = 42;
  if (!replay && t < 40.9) {
    const k = easeInOutCubic(prog(t, 37.2, 40.9));
    pos = [G + lerp(55, 27, k), lerp(34, 8.5, k), lerp(4, 8, k)]; look = [G + lerp(7, 9, k), lerp(0, 0.6, k), lerp(9, 11, k)]; fov = 44;
  } else if (!replay && t < CATCH) {
    const k = prog(t, 40.9, CATCH);
    pos = [G + lerp(19.5, 18.6, k), lerp(6.4, 6, k), lerp(-3.4, -2.2, k)]; look = [G + lerp(11.8, 10, k), 0.6, lerp(11, 14.5, k)]; fov = 44;
  } else if (!replay && t < LAT + 0.1) {
    const k = easeInOutCubic(prog(t, CATCH, LAT + 0.1));
    pos = [G + lerp(1.6, 2.4, k), lerp(5.2, 4.4, k), lerp(12.8, 13.8, k)]; look = [G + 7.2, 1.0, lerp(18.2, 19.2, k)]; fov = 42;
  } else if (!replay) {
    const a = at(allenK, Math.min(t, TD + 0.2));
    const lk = easeInOutCubic(prog(t, LAT + 0.1, TD));
    pos = [G + a[0] + lerp(6.5, 5.2, lk), lerp(2.4, 1.8, lk), a[1] - lerp(4.8, 4.0, lk)];
    look = [lerp(G + a[0], PY[0], 0.45), 0.8, lerp(a[1], PY[2], 0.45)]; fov = 44;
  } else {
    // repetición lateral en cámara lenta, siguiendo el balón
    const k = prog(t, RP, 50.6);
    pos = [G + lerp(-3.8, -3.0, k), lerp(1.1, 0.8, k), lerp(20.2, 21.2, k)];
    look = [lerp(G + allen[0], ball[0], 0.55), 0.9, lerp(allen[1], ball[2], 0.55)]; fov = 50;
  }
  const sh = shake(t, (!replay && td ? 0.12 * (1 - prog(t, TD, TD + 0.5)) : 0) + (replay && t > RP_HIT ? 0.06 * (1 - prog(t, RP_HIT, RP_HIT + 0.5)) : 0));
  const snowT = replay ? RP + (t - RP) * 0.22 : t;

  // trazos AR
  const pA = at(allenK, PASS), pC = at(coopK, CATCH), lC = at(coopK, LAT), lA = at(allenK, LATEND);
  const passPts = useMemo(() => [W(pA, 0.06), W([(pA[0] + pC[0]) / 2, (pA[1] + pC[1]) / 2], 0.06), W(pC, 0.06)], [pA[0], pA[1], pC[0], pC[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const latPts = useMemo(() => [W(lC, 0.07), W([(lC[0] + lA[0]) / 2 + 0.2, (lC[1] + lA[1]) / 2], 0.07), W(lA, 0.07)], [lC[0], lC[1], lA[0], lA[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const runPts = useMemo(() => [W(lA, 0.08), W(D0, 0.08), W(D1, 0.08), [G + 0.1, 0.08, SIDE - 0.1] as [number, number, number]], [lA[0], lA[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AbsoluteFill>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 42, position: [0, 30, 36] }}>
        <color attach="background" args={["#060c18"]} />
        <Fog color="#0c1626" near={replay ? 10 : 22} far={replay ? 70 : 140} />
        <Env intensity={0.55} />
        <Cam pos={[pos[0] + sh.x, pos[1] + sh.y, pos[2]]} look={look} fov={fov} />
        <hemisphereLight args={["#b8d4ff", "#1a2233", 0.55]} />
        <directionalLight position={[G + 40, 45, -30]} intensity={2.4} color="#f1f6ff" />
        <directionalLight position={[G - 30, 30, 60]} intensity={1.1} color="#cfe0ff" />
        <spotLight position={[G + 2, 9, SIDE - 3]} intensity={td ? 160 : 40} angle={0.6} penumbra={1} color={td ? C.orange : "#dbe9ff"} distance={30} />
        <Field left={C.navy} right={C.red} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><planeGeometry args={[170, 100]} /><meshStandardMaterial color="#e6eef8" transparent opacity={0.74} roughness={0.85} /></mesh>
        <Stands />
        {[[-40, 32, -75], [-80, 32, -40], [-80, 32, 60], [-20, 32, 78]].map((p, i) => (
          <group key={i}><LightTower position={p as [number, number, number]} on={1} facing={Math.atan2(-p[0], -p[2])} /><LightBeam position={p as [number, number, number]} target={[G, 0, 12]} opacity={0.05} length={100} radius={16} /></group>
        ))}
        {[[0, SIDE], [-10, SIDE], [0, -SIDE], [-10, -SIDE]].map(([u, w], i) => (<Pylon key={i} u={u} w={w} hit={i === 0 ? pylonHit : 0} />))}
        {/* jugadores */}
        {actors.map((a, i) => {
          const p = atS(a.keys, tau);
          const snapK = prog(tau, SNAP, SNAP + 0.3);
          const cr = a.crouch ? lerp(a.crouch[0], a.crouch[1], snapK) : 0;
          const tk = a.tackler ?? 0;
          const fall = tk ? coopFall * tk : 0;
          const base = runPose(a.keys, tau, cr);
          const pose: Pose = a.line
            ? { ...base, phase: tau * 8 + i, amp: Math.max(base.amp, 0.22 * snapK), push: snapK }
            : { ...base, armsUp: tk ? Math.min(1, prog(tau, CATCH + 0.2, LAT - 0.2)) * 0.9 : 0, fall };
          const facing = a.kit === "buf" ? OFF : DEF;
          const head = a.line ? facing : tk && tau > CATCH ? Math.atan2(coop[0] - p[0], coop[1] - p[1]) : headingOf(a.keys, tau, facing);
          return <Player key={i} kit={a.kit === "buf" ? KIT_BUF : KIT_SF} num={a.num} pose={pose} position={W(p)} heading={head} />;
        })}
        <Player kit={KIT_SF} num="31" pose={{ ...runPose(chaserK, tau), dive: chDive, armsUp: prog(tau, DIVE - 0.2, DIVE + 0.15) }} position={W(chaser, chDive > 0 ? -0.5 * chDive + Math.sin(Math.PI * chDive) * 0.35 : 0)} heading={headingOf(chaserK, Math.min(tau, TD), DEF)} />
        <Player kit={KIT_BUF} num="18" name="COOPER" pose={coopPose} position={W(coop)} heading={headingOf(coopK, tau, OFF)} />
        <Player kit={KIT_BUF} num="17" name="ALLEN" pose={allenPose} position={W(allen, allenY)} heading={allenHead} scale={1.04} glow={0.6} />
        <group position={ball} rotation={[tau * 9, tau * 2, Math.PI / 2.3]}><Ball scale={0.2} /></group>
        {/* trazos AR (solo en directo) */}
        {!replay && <Trace pts={passPts} k={prog(t, PASS, CATCH)} color={C.yellow} />}
        {!replay && <Trace pts={latPts} k={prog(t, LAT, LATEND)} color={C.red} dashed />}
        {!replay && <Trace pts={runPts} k={prog(t, LATEND, TD)} color={C.iceGlow} width={0.12} />}
        {/* etiquetas */}
        {!replay && <Label3D text="ALLEN" sub="QB #17" color={C.red} position={[G + allen[0], 3.1, allen[1]]} scale={0.55} opacity={(t < CATCH ? prog(t, 40.9, 41.3) : prog(t, LAT + 0.15, LAT + 0.4)) * (1 - prog(t, LATEND + 0.2, LATEND + 0.4))} />}
        {!replay && <Label3D text="COOPER" sub="WR #18" color={C.silver} position={[G + coop[0], 3.1, coop[1]]} scale={0.55} opacity={prog(t, 40.9, 41.3) * (1 - prog(t, CATCH - 0.2, CATCH))} />}
        {td && <Burst k={prog(tau, TD, TD + (replay ? 1.2 : 1.6))} origin={[G + 0.1, 0.4, SIDE - 0.2]} color="#f2f8ff" count={700} speed={replay ? 5 : 7} size={0.12} seed={77} gravity={4} />}
        <Particles t={snowT} count={4000} area={[36, 22, 36]} center={[look[0], 8, look[2]]} size={0.11} fall={2.4} drift={0.9} seed={51} />
        <Particles t={snowT} count={600} area={[10, 8, 10]} center={[pos[0] * 0.35 + look[0] * 0.65, pos[1], pos[2] * 0.35 + look[2] * 0.65]} size={0.05} fall={2} drift={0.5} seed={52} opacity={0.7} />
      </ThreeCanvas>

      {/* rótulos */}
      <Reveal t={t} a={37.4} b={50.55} style={{ top: 150, left: 60 }}>
        <Kicker>1 dic 2024 · Bills vs 49ers · Nieve</Kicker>
        <div style={{ marginTop: 12 }}><span style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: 34, letterSpacing: 4, color: "#e6edf5", background: "rgba(6,14,28,0.72)", padding: "4px 14px 0" }}>RECREACIÓN 3D ILUSTRATIVA</span></div>
      </Reveal>
      {!replay && [["PASE", PASS, C.yellow], ["LATERAL", LAT, C.red], ["CARRERA", LATEND, C.iceGlow]].map(([label, a, col]) => (
        t >= (a as number) && t < (a as number) + 1.4 ? (
          <div key={label as string} style={{ position: "absolute", top: 300, right: 70, transform: `scale(${easeOutBack(prog(t, a as number, (a as number) + 0.3))})`, opacity: 1 - prog(t, (a as number) + 1.1, (a as number) + 1.4), fontFamily: FONT_DISPLAY, fontSize: 120, color: col as string, textShadow: "0 8px 30px rgba(0,0,0,0.8)" }}>{label as string}</div>) : null
      ))}
      {td && !replay && (
        <div style={{ position: "absolute", top: 420, left: 0, right: 0, textAlign: "center", transform: `scale(${easeOutExpo(prog(t, TD, TD + 0.4)) * 0.2 + 0.8})`, opacity: prog(t, TD, TD + 0.12) }}>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 200, lineHeight: 0.85, background: "linear-gradient(180deg,#fff,#cfe2f5 50%,#7f96ad 52%,#fff)", WebkitBackgroundClip: "text", color: "transparent", filter: `drop-shadow(0 0 30px ${C.red})` }}>TOUCHDOWN</div>
        </div>
      )}
      {replay && (
        <>
          {/* barras de cine + sello de repetición */}
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 120, background: "#000" }} />
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 120, background: "#000" }} />
          <div style={{ position: "absolute", top: 290, left: 60, display: "flex", alignItems: "center", gap: 16, opacity: prog(t, RP + 0.1, RP + 0.3) }}>
            <span style={{ width: 26, height: 26, borderRadius: 13, background: C.red, opacity: Math.sin(t * 9) > -0.3 ? 1 : 0.2, boxShadow: `0 0 18px ${C.red}` }} />
            <span style={{ fontFamily: FONT_DISPLAY, fontSize: 64, color: "#fff", letterSpacing: 3 }}>REPETICIÓN</span>
            <span style={{ fontFamily: FONT_COND, fontWeight: 700, fontSize: 36, color: C.ice, letterSpacing: 4 }}>CÁMARA LENTA</span>
          </div>
          <div style={{ position: "absolute", top: 1480, left: 0, right: 0, textAlign: "center", opacity: prog(t, RP + 0.4, RP + 0.7) * (1 - prog(t, 50.25, 50.55)), transform: `translateY(${(1 - easeOutCubic(prog(t, RP + 0.4, RP + 0.8))) * 30}px)` }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 18, background: "rgba(6,14,28,0.85)", border: `3px solid ${C.orange}`, padding: "10px 28px", fontFamily: FONT_DISPLAY, fontSize: 64, color: "#fff", letterSpacing: 2 }}>
              <span style={{ width: 22, height: 50, background: C.orange, boxShadow: `0 0 20px ${C.orange}` }} />SE LANZA AL <span style={{ color: C.orange }}>PILÓN IZQUIERDO</span>
            </span>
          </div>
          {t >= RP_HIT && (
            <div style={{ position: "absolute", top: 400, left: 0, right: 0, textAlign: "center", opacity: prog(t, RP_HIT, RP_HIT + 0.15) }}>
              <div style={{ fontFamily: FONT_DISPLAY, fontSize: 170, lineHeight: 0.85, color: "#fff", textShadow: `0 0 40px ${C.orange}` }}>TOUCHDOWN</div>
            </div>
          )}
          <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: 1 - prog(t, RP, RP + 0.25), pointerEvents: "none" }} />
        </>
      )}
    </AbsoluteFill>
  );
};
