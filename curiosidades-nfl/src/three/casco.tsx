// Casco de fútbol americano realista, procedural. Emblemas ORIGINALES por equipo
// (no reproducen logos oficiales: son marcas registradas).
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

/* ---------- emblemas originales ---------- */
type Emblema = (c: CanvasRenderingContext2D, c1: string, c2: string) => void;
const contorno = (c: CanvasRenderingContext2D, color: string, w: number) => {
  c.lineJoin = "round";
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
};
const texto = (c: CanvasRenderingContext2D, t: string, x: number, y: number, tam: number, relleno: string, borde: string) => {
  c.font = `900 ${tam}px Arial Black, Arial`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = tam * 0.16;
  c.strokeStyle = borde;
  c.strokeText(t, x, y);
  c.fillStyle = relleno;
  c.fillText(t, x, y);
};

const EMBLEMAS: Record<string, Emblema> = {
  // Jacksonville: huella de felino con garras
  JAX: (c, c1, c2) => {
    const dedo = (x: number, y: number, rx: number, ry: number, a: number) => {
      c.beginPath();
      c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
      c.fillStyle = c2;
      c.fill();
      contorno(c, "#101820", 14);
      c.fill();
    };
    c.beginPath();
    c.moveTo(256, 250);
    c.bezierCurveTo(340, 250, 390, 330, 360, 390);
    c.bezierCurveTo(330, 440, 180, 440, 150, 390);
    c.bezierCurveTo(120, 330, 170, 250, 256, 250);
    c.fillStyle = c1;
    c.fill();
    contorno(c, "#101820", 16);
    c.fillStyle = c1;
    c.fill();
    dedo(150, 210, 38, 52, -0.4);
    dedo(215, 160, 38, 54, -0.1);
    dedo(300, 160, 38, 54, 0.1);
    dedo(365, 210, 38, 52, 0.4);
    c.fillStyle = "#f4f4f4";
    for (const [x, y, a] of [[150, 140, -0.4], [215, 92, -0.1], [300, 92, 0.1], [365, 140, 0.4]] as const) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.beginPath();
      c.moveTo(-10, 10);
      c.quadraticCurveTo(0, -40, 14, -46);
      c.quadraticCurveTo(8, -10, 10, 12);
      c.closePath();
      c.fill();
      c.restore();
    }
  },
  // Houston: estrella solitaria con monograma
  HOU: (c, c1, c2) => {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 90 : 210;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      c.lineTo(256 + Math.cos(a) * r, 266 + Math.sin(a) * r);
    }
    c.closePath();
    c.fillStyle = c2;
    c.fill();
    contorno(c, "#ffffff", 16);
    texto(c, "H", 256, 280, 150, "#ffffff", c1);
  },
  // Denver: herradura en llamas
  DEN: (c, c1, c2) => {
    c.lineCap = "round";
    c.beginPath();
    c.arc(256, 230, 140, Math.PI * 0.85, Math.PI * 2.15);
    c.lineWidth = 78;
    c.strokeStyle = "#ffffff";
    c.stroke();
    c.lineWidth = 58;
    c.strokeStyle = c1;
    c.stroke();
    c.fillStyle = c2;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * 0.9 + (i / 6) * Math.PI * 1.2;
      c.beginPath();
      c.arc(256 + Math.cos(a) * 140, 230 + Math.sin(a) * 140, 9, 0, Math.PI * 2);
      c.fill();
    }
    texto(c, "D", 256, 250, 130, c2, "#ffffff");
  },
  // Las Vegas: escudo con daga
  LV: (c, c1, c2) => {
    c.beginPath();
    c.moveTo(256, 60);
    c.lineTo(420, 120);
    c.quadraticCurveTo(420, 360, 256, 460);
    c.quadraticCurveTo(92, 360, 92, 120);
    c.closePath();
    c.fillStyle = "#111";
    c.fill();
    contorno(c, c1, 20);
    c.fillStyle = c1;
    c.beginPath();
    c.moveTo(256, 110);
    c.lineTo(276, 330);
    c.lineTo(256, 380);
    c.lineTo(236, 330);
    c.closePath();
    c.fill();
    c.fillRect(196, 316, 120, 22);
    c.fillRect(246, 338, 20, 60);
    texto(c, "LV", 256, 230, 86, "#ffffff", "#111");
  },
  // Miami: ola y sol
  MIA: (c, c1, c2) => {
    c.beginPath();
    c.arc(300, 210, 120, 0, Math.PI * 2);
    c.fillStyle = c2;
    c.fill();
    contorno(c, "#ffffff", 14);
    c.fillStyle = c2;
    c.fill();
    c.beginPath();
    c.moveTo(60, 380);
    c.bezierCurveTo(140, 200, 300, 180, 330, 290);
    c.bezierCurveTo(270, 250, 220, 300, 250, 340);
    c.bezierCurveTo(330, 340, 400, 330, 450, 380);
    c.closePath();
    c.fillStyle = c1;
    c.fill();
    contorno(c, "#ffffff", 16);
    c.fillStyle = c1;
    c.fill();
  },
  // Green Bay: escudo dorado con monograma
  GB: (c, c1, c2) => {
    c.beginPath();
    c.moveTo(256, 70);
    c.lineTo(420, 130);
    c.quadraticCurveTo(410, 370, 256, 450);
    c.quadraticCurveTo(102, 370, 92, 130);
    c.closePath();
    c.fillStyle = c2;
    c.fill();
    contorno(c, "#ffffff", 18);
    texto(c, "GB", 256, 260, 140, c1, "#ffffff");
  },
  // Detroit: tres zarpazos
  DET: (c, c1, c2) => {
    c.fillStyle = c2;
    c.strokeStyle = "#ffffff";
    for (let k = 0; k < 3; k++) {
      c.save();
      c.translate(150 + k * 95, 256);
      c.rotate(0.35);
      c.beginPath();
      c.moveTo(0, -200);
      c.quadraticCurveTo(46, 0, 0, 200);
      c.quadraticCurveTo(14, 0, 0, -200);
      c.closePath();
      c.lineWidth = 16;
      c.stroke();
      c.fill();
      c.restore();
    }
  },
  // Minnesota: cuerno de batalla
  MIN: (c, c1, c2) => {
    c.beginPath();
    c.moveTo(80, 330);
    c.quadraticCurveTo(220, 380, 360, 230);
    c.quadraticCurveTo(400, 180, 430, 110);
    c.lineTo(470, 140);
    c.quadraticCurveTo(440, 210, 400, 270);
    c.quadraticCurveTo(250, 450, 70, 390);
    c.closePath();
    c.fillStyle = c2;
    c.fill();
    contorno(c, "#ffffff", 16);
    c.fillStyle = c2;
    c.fill();
    c.strokeStyle = c1;
    c.lineWidth = 14;
    for (const x of [180, 260, 330]) {
      c.beginPath();
      c.moveTo(x, 300 + (x - 180) * -0.4);
      c.lineTo(x + 30, 370 + (x - 180) * -0.6);
      c.stroke();
    }
  },
};

const texturaEmblema = (abrev: string, c1: string, c2: string) => {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const c = cv.getContext("2d")!;
  (EMBLEMAS[abrev] ?? ((cc: CanvasRenderingContext2D) => texto(cc, abrev, 256, 256, 160, "#fff", "#000")))(c, c1, c2);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
};

/* ---------- material de pintura con franja, emblema y acolchado interior ---------- */
const materialCasco = (c1: string, c2: string, mascara: string, emblema: THREE.Texture, brillo: number) => {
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
    uC1: { value: new THREE.Color(c1) },
    uC2: { value: new THREE.Color(c2) },
    uBlanco: { value: new THREE.Color(mascara === "#e9eef0" ? "#ffffff" : "#f2f2f2") },
    uLogo: { value: emblema },
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vP;\nvarying vec3 vN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position;\nvN = objectNormal;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vP;\nvarying vec3 vN;\nuniform vec3 uC1;\nuniform vec3 uC2;\nuniform vec3 uBlanco;\nuniform sampler2D uLogo;")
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
  // emblema a ambos lados, mirando hacia delante
  vec2 uv = vec2(0.5 + (vP.z + 0.12)/0.8, 0.5 + (vP.y - 0.1)/0.8);
  float lado = smoothstep(0.5, 0.75, abs(n.x));
  if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) {
    vec4 L = texture2D(uLogo, uv);
    L.rgb = pow(L.rgb, vec3(2.2));
    col = mix(col, L.rgb, L.a * lado);
  }
  if (interior) col = vec3(0.025, 0.025, 0.03);
  diffuseColor.rgb = col;
}`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nif (dot(normalize(vN), normalize(vP - vec3(0.,-0.2,0.))) < 0.0) roughnessFactor = 0.95;",
      );
  };
  m.customProgramCacheKey = () => "casco";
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
  const mat = useMemo(() => materialCasco(c1, c2, mascara, texturaEmblema(abrev, c1, c2), 1), [c1, c2, mascara, abrev]);
  mat.envMapIntensity = 1.2 * Math.max(0.05, brillo);
  const metal = useMemo(() => new THREE.MeshPhysicalMaterial({ color: mascara, metalness: 0.35, roughness: 0.35, clearcoat: 0.6 }), [mascara]);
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
