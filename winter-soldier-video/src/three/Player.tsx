import React, { useMemo } from "react";
import * as THREE from "three";
import { rng } from "../lib/time";

/** Uniforme genérico (sin logos). ice = diseño "hielo" (hombros escarchados, números plateados). */
export type Kit = { jersey: string; number: string; outline: string; pants: string; socks: string; helmet: string; stripe: string; mask: string; skin: string; ice?: boolean };

export const KIT_BUF: Kit = { jersey: "#f4f7fb", number: "#1f5fd0", outline: "#C8102E", pants: "#1846a3", socks: "#1846a3", helmet: "#1f4fd1", stripe: "#C8102E", mask: "#e9edf2", skin: "#1b2230" };
export const KIT_SF: Kit = { jersey: "#a5141e", number: "#ffffff", outline: "#c9a227", pants: "#c9a227", socks: "#a5141e", helmet: "#c9a227", stripe: "#a5141e", mask: "#e9e9e9", skin: "#1b2230" };
/** Uniforme de hielo (final): blanco, hombros escarchados, número plateado con borde azul, casco azul. */
export const KIT_ICE: Kit = { jersey: "#f7f9fc", number: "#c3ccd6", outline: "#1f4fd1", pants: "#f1f4f8", socks: "#1f4fd1", helmet: "#1f4fd1", stripe: "#ffffff", mask: "#e9edf2", skin: "#1b2230", ice: true };

export type Pose = {
  phase: number;   // ciclo de zancada (rad), sincronizado con la distancia
  amp: number;     // 0 = quieto, 1 = sprint
  crouch: number;  // 0..1 postura baja (línea / bloqueo)
  dive: number;    // 0..1 plancha horizontal hacia delante
  fall?: number;   // 0..1 derribado (cae de lado)
  armsUp?: number; // 0..1 brazos al frente (recepción / placaje)
  throwA?: number; // ángulo continuo del brazo de lanzar (0 = abajo; 2.6 armado; 4.1 suelta; 5.5 seguimiento)
  push?: number;   // 0..1 brazos de bloqueo (línea)
  t?: number;      // tiempo (micro-movimientos)
};

const mats = new Map<string, THREE.Material>();
const mat = (c: string, rough = 0.55, metal = 0, clear = 0) => {
  const k = c + rough + metal + clear;
  if (!mats.has(k)) mats.set(k, clear ? new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, metalness: metal, clearcoat: clear, clearcoatRoughness: 0.1 }) : new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal }));
  return mats.get(k)!;
};

const texCache = new Map<string, THREE.Texture>();
/** Textura envolvente del torso: frente (u≈0.25) número; espalda (u≈0.75) nombre + número. */
const jerseyWrap = (kit: Kit, num: string, name?: string) => {
  const key = JSON.stringify(kit) + num + (name ?? "");
  if (texCache.has(key)) return texCache.get(key)!;
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d")!;
  g.fillStyle = kit.jersey; g.fillRect(0, 0, 1024, 512);
  if (kit.ice) { // hombros escarchados: degradado gris + grietas de hielo
    const gr = g.createLinearGradient(0, 0, 0, 260); gr.addColorStop(0, "#9aa6b3"); gr.addColorStop(0.55, "#c4ccd5"); gr.addColorStop(1, "rgba(247,249,252,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 260);
    const r = rng(1717);
    for (let i = 0; i < 7000; i++) { const y = Math.pow(r(), 1.6) * 300; g.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.4})`; g.fillRect(r() * 1024, y, 2, 2); }
    g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 2.2;
    for (let i = 0; i < 60; i++) { let x = r() * 1024, y = r() * 170; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 90; y += (r() - 0.3) * 40; g.lineTo(x, y); } g.stroke(); }
  } else {
    g.fillStyle = kit.outline; g.fillRect(0, 0, 1024, 26); // canesú
  }
  const drawNum = (cx: number, cy: number, size: number) => {
    g.font = `${size}px Bebas`; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineJoin = "round"; g.lineWidth = size * 0.09; g.strokeStyle = kit.outline; g.strokeText(num, cx, cy);
    if (kit.ice) { const gr = g.createLinearGradient(0, cy - size / 2, 0, cy + size / 2); gr.addColorStop(0, "#e9eef3"); gr.addColorStop(0.5, "#b8c2cd"); gr.addColorStop(1, "#dfe5eb"); g.fillStyle = gr; } else g.fillStyle = kit.number;
    g.fillText(num, cx, cy);
  };
  drawNum(256, 300, 270);
  if (name) {
    if (kit.ice) { g.fillStyle = "#ffffff"; g.fillRect(768 - 150, 70, 300, 84); }
    g.font = "76px Bebas"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = kit.ice ? kit.outline : kit.number; g.fillText(name, 768, 116);
    drawNum(768, 330, 260);
  } else drawNum(768, 300, 270);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  texCache.set(key, t); return t;
};

/** Hombreras escarchadas (uniforme de hielo): gris plateado con grietas blancas. */
const frostPadMat = () => {
  const key = "frostpad";
  if (mats.has(key)) return mats.get(key)!;
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#8f9cab"); gr.addColorStop(0.6, "#b9c3ce"); gr.addColorStop(1, "#e8edf2");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  const r = rng(4242);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.45})`; g.fillRect(r() * 512, r() * 256, 2, 2); }
  g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 1.8;
  for (let i = 0; i < 45; i++) { let x = r() * 512, y = r() * 256; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.15 });
  mats.set(key, m); return m;
};

const L = (a: number, b: number, k: number) => a + (b - a) * k;

/** Jugador estilizado. Origen en los pies; mira hacia +Z local. 1 unidad = 1 yarda (~2,1 de alto). */
export const Player: React.FC<{ kit: Kit; num: string; name?: string; pose: Pose; position: [number, number, number]; heading: number; scale?: number; glow?: number }> = ({ kit, num, name, pose, position, heading, scale = 1, glow = 0 }) => {
  const torsoMat = useMemo(() => new THREE.MeshPhysicalMaterial({ map: jerseyWrap(kit, num, name), roughness: kit.ice ? 0.45 : 0.62, sheen: 0.4, sheenColor: new THREE.Color("#ffffff"), emissive: new THREE.Color("#7cc8ff"), emissiveIntensity: glow * 0.15 }), [kit, num, name, glow]);
  const { phase, amp, crouch, dive } = pose;
  const fall = pose.fall ?? 0, armsUp = pose.armsUp ?? 0, push = pose.push ?? 0, tt = pose.t ?? 0;
  const s = Math.sin(phase), c = Math.cos(phase);
  // zancada: muslo adelante/atrás, rodilla flexiona en la recuperación, rebote vertical y torsión
  const thigh = (sd: number) => -sd * s * 0.95 * amp - crouch * 0.75;
  const knee = (sd: number) => 0.12 + crouch * 1.25 + Math.max(0, sd * c) * 1.5 * amp + Math.max(0, -sd * s) * 0.35 * amp;
  const bob = Math.abs(c) * 0.07 * amp;
  const twist = s * 0.16 * amp;
  const lean = 0.08 + amp * 0.32 + crouch * 0.7 + push * 0.15;
  const hipY = 1.0 - crouch * 0.36 + bob - amp * 0.04 - dive * 0.1;
  const legK = 1 - dive;
  const idle = Math.sin(tt * 2.1 + num.length) * 0.03 * (1 - amp);
  // brazos: bombeo con codo a ~90°; placaje/recepción al frente; plancha: estirados por encima de la cabeza
  const shoulder = (sd: number) => {
    let a = L(sd * s * 1.0 * amp + idle, -1.35, Math.max(armsUp, push * 0.9));
    a = L(a, -2.95, dive);
    if (sd < 0 && pose.throwA !== undefined && pose.throwA > 0) a = L(a, pose.throwA, Math.min(1, pose.throwA * 3));
    return a;
  };
  const elbow = (sd: number) => {
    let e = L(-1.25 - amp * 0.3, -0.25, Math.max(armsUp, dive));
    if (sd < 0 && pose.throwA !== undefined && pose.throwA > 0) e = pose.throwA < 2.7 ? -1.5 : L(-1.5, -0.2, Math.min(1, (pose.throwA - 2.7) / 1.4));
    return e;
  };
  return (
    <group position={position} rotation={[0, heading, 0]} scale={scale}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, dive * 0.6]}><circleGeometry args={[0.5 + dive * 0.45, 28]} /><meshBasicMaterial color="#000" transparent opacity={0.3} depthWrite={false} /></mesh>
      <group rotation={[0, 0, fall * 1.45]} position={[0, -fall * 0.6, 0]}>
        <group position={[0, hipY, 0]} rotation={[dive * 1.42, 0, 0]}>
          {/* piernas */}
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * 0.15, 0, 0]} rotation={[thigh(sd) * legK + dive * 0.3, 0, sd * 0.03]}>
              <mesh position={[0, -0.24, 0]} material={mat(kit.pants, 0.5)}><cylinderGeometry args={[0.135, 0.095, 0.5, 14]} /></mesh>
              <mesh position={[0, -0.5, 0.02]} material={mat(kit.pants, 0.5)}><sphereGeometry args={[0.1, 12, 10]} /></mesh>
              <group position={[0, -0.5, 0]} rotation={[knee(sd) * legK + dive * 0.25, 0, 0]}>
                <mesh position={[0, -0.23, 0]} material={mat(kit.socks, 0.6)}><cylinderGeometry args={[0.09, 0.065, 0.46, 12]} /></mesh>
                <group position={[0, -0.47, 0]} rotation={[-0.2 * amp * Math.max(0, sd * s), 0, 0]}>
                  <mesh position={[0, -0.02, 0.08]} scale={[0.75, 0.55, 1.6]} material={mat("#0d1117", 0.35, 0, 0.6)}><sphereGeometry args={[0.1, 14, 10]} /></mesh>
                </group>
              </group>
            </group>
          ))}
          {/* tronco */}
          <group rotation={[lean * (1 - dive), twist * (1 - dive), 0]}>
            <mesh position={[0, 0.06, 0]} scale={[1, 1, 0.75]} material={mat(kit.pants, 0.5)}><cylinderGeometry args={[0.24, 0.23, 0.26, 16]} /></mesh>
            <mesh position={[0, 0.17, 0]} scale={[1, 1, 0.75]} material={mat(kit.ice ? kit.outline : "#0c0f14", 0.5)}><cylinderGeometry args={[0.245, 0.245, 0.05, 16]} /></mesh>
            <mesh position={[0, 0.47, 0]} scale={[1, 1, 0.68]} material={torsoMat}><cylinderGeometry args={[0.33, 0.25, 0.6, 24, 1, false, -Math.PI / 2]} /></mesh>
            {/* hombreras */}
            <mesh position={[0, 0.77, 0]} scale={[0.5, 0.17, 0.3]} material={kit.ice ? frostPadMat() : mat(kit.jersey, 0.55)}><sphereGeometry args={[1, 24, 14]} /></mesh>
            {[-1, 1].map((sd) => (<mesh key={sd} position={[sd * 0.4, 0.72, 0]} rotation={[0, 0, sd * 0.55]} scale={[0.17, 0.08, 0.27]} material={kit.ice ? frostPadMat() : mat(kit.outline, 0.55)}><sphereGeometry args={[1, 14, 10]} /></mesh>))}
            {/* brazos */}
            {[-1, 1].map((sd) => (
              <group key={sd} position={[sd * 0.43, 0.72, 0]} rotation={[shoulder(sd), 0, sd * (0.1 + crouch * 0.12 + push * 0.05) + sd * dive * -0.08]}>
                <mesh position={[0, -0.19, 0]} material={kit.ice ? frostPadMat() : mat(kit.jersey, 0.6)}><cylinderGeometry args={[0.1, 0.08, 0.38, 12]} /></mesh>
                <group position={[0, -0.38, 0]} rotation={[elbow(sd), 0, 0]}>
                  <mesh position={[0, -0.17, 0]} material={mat(kit.skin, 0.6)}><cylinderGeometry args={[0.07, 0.058, 0.34, 10]} /></mesh>
                  <mesh position={[0, -0.37, 0.01]} scale={[0.8, 1.1, 0.6]} material={mat(kit.ice ? "#f2f4f7" : "#0c0f14", 0.5)}><sphereGeometry args={[0.075, 12, 10]} /></mesh>
                </group>
              </group>
            ))}
            {/* cuello + casco */}
            <mesh position={[0, 0.9, 0]} material={mat(kit.skin, 0.6)}><cylinderGeometry args={[0.075, 0.09, 0.12, 10]} /></mesh>
            <group position={[0, 1.06, 0.02]} rotation={[-lean * 0.5 * (1 - dive) - dive * 0.5, 0, 0]}>
              <mesh scale={[1, 1.02, 1.1]} material={mat(kit.helmet, 0.18, 0.35, 1)}><sphereGeometry args={[0.2, 28, 20]} /></mesh>
              <mesh rotation={[0, Math.PI / 2, 0]} material={mat(kit.stripe, 0.3)}><torusGeometry args={[0.206, 0.022, 6, 28, Math.PI]} /></mesh>
              {[0, 1, 2].map((i) => (<mesh key={i} position={[0, -0.04 - i * 0.05, 0.2]} rotation={[0, 0, Math.PI / 2]} material={mat(kit.mask, 0.35, 0.5)}><cylinderGeometry args={[0.011, 0.011, 0.26, 6]} /></mesh>))}
              {[-1, 1].map((sd) => (<mesh key={sd} position={[sd * 0.12, -0.09, 0.15]} rotation={[0.4, 0, 0]} material={mat(kit.mask, 0.35, 0.5)}><cylinderGeometry args={[0.011, 0.011, 0.14, 6]} /></mesh>))}
              <mesh position={[0, -0.03, 0.13]} material={mat("#05070b", 0.9)}><boxGeometry args={[0.2, 0.1, 0.1]} /></mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};
