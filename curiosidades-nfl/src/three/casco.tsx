// Casco de fútbol americano realista, procedural. Colores, franjas y careta de cada equipo, sin logos.
import { useMemo } from "react";
import * as THREE from "three";
import { campo, mallar, Prim } from "./sdf";

/* ---------- carcasa (una sola geometría compartida por todos los equipos) ---------- */
let CARCASA: THREE.BufferGeometry | null = null;
const carcasa = () => {
  if (CARCASA) return CARCASA;
  const P = (x: Partial<Prim> & Pick<Prim, "a">): Prim => ({ hueso: "c", color: "#fff", ...x }) as Prim;
  const prims: Prim[] = [
    P({ a: [0, 0, -0.02], e: [0.97, 1.0, 1.15], k: 0.05 }),
    // la nuca baja más hacia atrás
    P({ a: [0, -0.42, -0.5], e: [0.86, 0.62, 0.72], k: 0.25 }),
    // orejeras / mandíbula
    P({ a: [0.66, -0.55, 0.28], e: [0.3, 0.42, 0.5], k: 0.22 }),
    P({ a: [-0.66, -0.55, 0.28], e: [0.3, 0.42, 0.5], k: 0.22 }),
    // hueco interior (grosor de la carcasa)
    P({ a: [0, -0.06, 0.0], e: [0.87, 0.9, 1.04], resta: true, k: 0.03 }),
    P({ a: [0, -0.5, -0.45], e: [0.76, 0.56, 0.64], resta: true, k: 0.12 }),
    P({ a: [0.58, -0.56, 0.28], e: [0.24, 0.4, 0.46], resta: true, k: 0.1 }),
    P({ a: [-0.58, -0.56, 0.28], e: [0.24, 0.4, 0.46], resta: true, k: 0.1 }),
    // abertura de la cara
    P({ a: [0, -0.6, 1.02], e: [0.6, 0.66, 0.62], resta: true, k: 0.06 }),
    // borde inferior (sube hacia la cara, baja en la nuca)
    P({ a: [0, -2.02, 0.55], e: [2.4, 1.12, 1.6], resta: true, k: 0.05 }),
    // orificios de oído
    P({ a: [0.93, -0.3, 0.12], e: [0.12, 0.085, 0.085], resta: true, k: 0.02 }),
    P({ a: [-0.93, -0.3, 0.12], e: [0.12, 0.085, 0.085], resta: true, k: 0.02 }),
    // ranuras de ventilación arriba
    P({ a: [0.2, 0.93, -0.25], e: [0.05, 0.12, 0.16], resta: true, k: 0.02 }),
    P({ a: [-0.2, 0.93, -0.25], e: [0.05, 0.12, 0.16], resta: true, k: 0.02 }),
  ];
  const f = campo(prims);
  const { pos, nor, idx } = mallar(f, [-1.12, -1.15, -1.3], [1.12, 1.12, 1.3], 0.016);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setIndex(idx);
  CARCASA = g;
  return g;
};

/* ---------- diseño de casco por equipo: colores, franja y careta (sin logos) ---------- */
type Diseno = { casco: string; mascara: string; franja?: { centro: string; borde?: string; ancho?: number } ; mate?: boolean };
export const DISENO: Record<string, Diseno> = {
  JAX: { casco: "#0b0b0d", mascara: "#0b0b0d" },
  HOU: { casco: "#03202F", mascara: "#03202F" },
  DEN: { casco: "#0A2343", mascara: "#0A2343", franja: { centro: "#FB4F14", borde: "#ffffff" } },
  LV: { casco: "#A5ACAF", mascara: "#8f969a", franja: { centro: "#000000", ancho: 0.1 } },
  MIA: { casco: "#f4f6f7", mascara: "#008E97", franja: { centro: "#008E97", borde: "#FC4C02" } },
  GB: { casco: "#FFB612", mascara: "#203731", franja: { centro: "#ffffff", borde: "#203731" } },
  DET: { casco: "#0076B6", mascara: "#c3c8cc" },
  MIN: { casco: "#4F2683", mascara: "#4F2683" },
};

/* ---------- material de pintura con franja y acolchado interior ---------- */
const materialCasco = (d: Diseno, brillo: number) => {
  const m = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    metalness: 0.15,
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.2 * brillo,
    side: THREE.DoubleSide,
  });
  const u = {
    uC1: { value: new THREE.Color(d.casco) },
    uC2: { value: new THREE.Color(d.franja?.centro ?? d.casco) },
    uBlanco: { value: new THREE.Color(d.franja?.borde ?? d.franja?.centro ?? d.casco) },
    uAncho: { value: d.franja?.ancho ?? 0.08 },
    uHay: { value: d.franja ? 1 : 0 },
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vP;\nvarying vec3 vN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position;\nvN = objectNormal;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vP;\nvarying vec3 vN;\nuniform vec3 uC1;\nuniform vec3 uC2;\nuniform vec3 uBlanco;\nuniform float uAncho;\nuniform float uHay;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{
  vec3 n = normalize(vN);
  bool interior = dot(n, normalize(vP - vec3(0.,-0.2,0.))) < 0.0;
  vec3 col = uC1;
  // franja central con filetes blancos
  float ax = abs(vP.x);
  float arriba = smoothstep(-0.05, 0.1, vP.y + vP.z*0.35 + 0.15);
  float franja = (1.-smoothstep(0.075,0.085,ax)) * arriba;
  float filete = (smoothstep(0.095,0.1,ax) - smoothstep(0.125,0.13,ax)) * arriba;
  col = mix(col, uC2, franja);
  col = mix(col, uBlanco, filete);

  if (interior) col = vec3(0.025, 0.025, 0.03);
  diffuseColor.rgb = col;
}`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nif (dot(normalize(vN), normalize(vP - vec3(0.,-0.2,0.))) < 0.0) roughnessFactor = 0.95;",
      );
  };
  m.customProgramCacheKey = () => "casco2";
  return m;
};

/* ---------- careta ---------- */
const tubo = (pts: [number, number, number][], r = 0.032) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.3), 64, r, 12, false);

const careta = () => {
  // barras horizontales siguiendo el contorno de la cara
  const arco = (y: number, rx: number, rz: number, z0: number, ang: number) => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 16; i++) {
      const a = -ang + (i / 16) * ang * 2;
      pts.push([Math.sin(a) * rx, y, z0 + Math.cos(a) * rz]);
    }
    return pts;
  };
  const g: THREE.BufferGeometry[] = [
    tubo(arco(-0.06, 0.7, 0.55, 0.68, 1.15)),
    tubo(arco(-0.36, 0.62, 0.5, 0.72, 1.12)),
    tubo(arco(-0.62, 0.5, 0.42, 0.72, 1.0)),
    tubo(arco(-0.84, 0.32, 0.28, 0.78, 0.95)),
    // verticales
    tubo([[0, -0.06, 1.23], [0, -0.36, 1.22], [0, -0.62, 1.14], [0, -0.84, 1.06]]),
    tubo([[0.33, -0.06, 1.16], [0.3, -0.36, 1.15], [0.24, -0.62, 1.08], [0.15, -0.84, 1.03]]),
    tubo([[-0.33, -0.06, 1.16], [-0.3, -0.36, 1.15], [-0.24, -0.62, 1.08], [-0.15, -0.84, 1.03]]),
    // anclajes laterales a la carcasa
    tubo([[0.64, -0.06, 0.95], [0.7, -0.3, 0.88], [0.6, -0.62, 0.86]]),
    tubo([[-0.64, -0.06, 0.95], [-0.7, -0.3, 0.88], [-0.6, -0.62, 0.86]]),
  ];
  return g;
};

export const CascoReal: React.FC<{ c1: string; c2: string; mascara: string; abrev: string; brillo?: number }> = ({ c1, c2, mascara, abrev, brillo = 1 }) => {
  const geo = useMemo(() => carcasa(), []);
  const barras = useMemo(() => careta(), []);
  const d = DISENO[abrev] ?? { casco: c1, mascara, franja: { centro: c2 } };
  const mat = useMemo(() => materialCasco(d, 1), [abrev]);
  mat.envMapIntensity = 1.2 * Math.max(0.05, brillo);
  const metal = useMemo(() => new THREE.MeshPhysicalMaterial({ color: d.mascara, metalness: 0.35, roughness: 0.35, clearcoat: 0.6 }), [abrev]);
  const goma = useMemo(() => new THREE.MeshStandardMaterial({ color: "#151517", roughness: 0.85 }), []);
  const clip = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d8dde3", metalness: 0.8, roughness: 0.3 }), []);
  return (
    <group>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      {barras.map((b, i) => (
        <mesh key={i} geometry={b} material={metal} castShadow />
      ))}
      {/* clips de la careta */}
      {[1, -1].map((s) => (
        <group key={s}>
          <mesh position={[0.66 * s, -0.04, 0.93]} material={clip}>
            <boxGeometry args={[0.1, 0.08, 0.07]} />
          </mesh>
          <mesh position={[0.62 * s, -0.6, 0.85]} material={clip}>
            <boxGeometry args={[0.1, 0.08, 0.07]} />
          </mesh>
          {/* barbiquejo */}
          <mesh position={[0.5 * s, -0.86, 0.72]} rotation={[0.3, s * 0.6, 0]} material={goma}>
            <boxGeometry args={[0.04, 0.05, 0.42]} />
          </mesh>
          {/* almohadillas de mandíbula */}
          <mesh position={[0.62 * s, -0.5, 0.38]} scale={[0.12, 0.3, 0.32]} material={goma}>
            <sphereGeometry args={[1, 20, 14]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, -0.98, 0.86]} scale={[0.17, 0.11, 0.12]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshPhysicalMaterial color="#f2f2f2" roughness={0.3} clearcoat={1} />
      </mesh>
      {/* protector trasero */}
      <mesh position={[0, -0.66, -1.04]} rotation={[0.35, 0, 0]} scale={[0.36, 0.09, 0.08]} material={goma}>
        <sphereGeometry args={[1, 24, 12]} />
      </mesh>
    </group>
  );
};
