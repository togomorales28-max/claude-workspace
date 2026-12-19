// Jaguar, león y guerrero vikingo: cuerpos orgánicos con esqueleto y animación procedural.
import { useMemo } from "react";
import * as THREE from "three";
import { construirParte, crearEsqueleto, DefHueso, materialPiel, Parte, Prim, V3 } from "./sdf";

const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => x * x * (3 - 2 * x);

type Rig = { grupo: THREE.Group; h: Record<string, THREE.Bone> };

const montar = (defs: DefHueso[], partes: Parte[], extras: (h: Record<string, THREE.Bone>, at: Record<string, V3>) => void): Rig => {
  const { huesos, at, lista } = crearEsqueleto(defs);
  const nombres = defs.map((d) => d.n);
  const grupo = new THREE.Group();
  const raiz = huesos[defs[0].n];
  let piel: THREE.SkinnedMesh | null = null;
  for (const p of partes) {
    const g = construirParte(p, at, nombres);
    if (p.rigida) {
      const m = new THREE.Mesh(g, p.material);
      m.castShadow = true;
      huesos[p.rigida].add(m);
    } else {
      piel = new THREE.SkinnedMesh(g, p.material);
      piel.castShadow = true;
      piel.frustumCulled = false;
    }
  }
  if (piel) {
    piel.add(raiz);
    piel.bind(new THREE.Skeleton(lista));
    grupo.add(piel);
  } else grupo.add(raiz);
  extras(huesos, at);
  grupo.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  return { grupo, h: huesos };
};

/** Malla rígida de three pegada a un hueso, colocada en coordenadas de reposo del mundo. */
const pegar = (h: THREE.Bone, at: V3, geo: THREE.BufferGeometry, mat: THREE.Material, pos: V3, rot: V3 = [0, 0, 0], esc: V3 = [1, 1, 1]) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0] - at[0], pos[1] - at[1], pos[2] - at[2]);
  m.rotation.set(...rot);
  m.scale.set(...esc);
  m.castShadow = true;
  h.add(m);
  return m;
};

const ojo = (h: THREE.Bone, at: V3, pos: V3, iris: string, r = 0.045) => {
  const g = new THREE.Group();
  g.position.set(pos[0] - at[0], pos[1] - at[1], pos[2] - at[2]);
  const bola = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshPhysicalMaterial({ color: iris, emissive: iris, emissiveIntensity: 0.35, roughness: 0.05, clearcoat: 1 }));
  const pupila = new THREE.Mesh(new THREE.SphereGeometry(r * 0.55, 16, 12), new THREE.MeshBasicMaterial({ color: "#050505" }));
  pupila.position.set(0, 0, r * 0.62);
  pupila.scale.set(0.45, 1, 0.5);
  const brillo = new THREE.Mesh(new THREE.SphereGeometry(r * 0.18, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  brillo.position.set(r * 0.3, r * 0.35, r * 0.85);
  g.add(bola, pupila, brillo);
  h.add(g);
};

/* =====================================================================
   FELINO (jaguar / león) — mira hacia +z, altura a la cruz ≈ 1.05
   ===================================================================== */
const HUESOS_FELINO = (): DefHueso[] => {
  const d: DefHueso[] = [
    { n: "raiz", p: null, at: [0, 0.98, -0.55] },
    { n: "cadera", p: "raiz", at: [0, 0.98, -0.75] },
    { n: "lomo", p: "raiz", at: [0, 1.0, -0.2] },
    { n: "pecho", p: "lomo", at: [0, 1.02, 0.42] },
    { n: "cuello", p: "pecho", at: [0, 1.12, 0.78] },
    { n: "cabeza", p: "cuello", at: [0, 1.36, 1.08] },
    { n: "mandibula", p: "cabeza", at: [0, 1.3, 1.16] },
    { n: "cola1", p: "cadera", at: [0, 1.0, -1.08] },
    { n: "cola2", p: "cola1", at: [0, 0.92, -1.42] },
    { n: "cola3", p: "cola2", at: [0, 0.76, -1.7] },
    { n: "cola4", p: "cola3", at: [0, 0.56, -1.9] },
    { n: "cola5", p: "cola4", at: [0, 0.38, -2.02] },
  ];
  for (const [s, l] of [[1, "D"], [-1, "I"]] as const) {
    d.push(
      { n: "muslo" + l, p: "cadera", at: [0.2 * s, 0.95, -0.82] },
      { n: "rodilla" + l, p: "muslo" + l, at: [0.23 * s, 0.56, -0.58] },
      { n: "corvejon" + l, p: "rodilla" + l, at: [0.23 * s, 0.26, -0.86] },
      { n: "hombro" + l, p: "pecho", at: [0.22 * s, 0.98, 0.5] },
      { n: "codo" + l, p: "hombro" + l, at: [0.24 * s, 0.6, 0.38] },
      { n: "muneca" + l, p: "codo" + l, at: [0.24 * s, 0.17, 0.5] },
    );
  }
  return d;
};

const primsFelino = (leon: boolean): { cuerpo: Prim[]; mandibula: Prim[] } => {
  const base = leon ? "#b97c3c" : "#c98526";
  const vientre = leon ? "#d6b88a" : "#e6cfa6";
  const P = (x: Omit<Prim, "color"> & { color?: string }): Prim => ({ color: base, vientre, manchas: 1, ...x });
  const cuerpo: Prim[] = [
    // torso
    P({ a: [0, 1.0, 0.32], e: [0.34, 0.42, 0.52], hueso: "pecho", k: 0.18 }),
    P({ a: [0, 0.95, -0.22], e: [0.29, 0.33, 0.5], hueso: "lomo", k: 0.18 }),
    P({ a: [0, 0.98, -0.74], e: [0.3, 0.34, 0.4], hueso: "cadera", k: 0.16 }),
    P({ a: [0.16, 1.12, 0.5], e: [0.12, 0.2, 0.22], hueso: "hombroD", k: 0.12 }),
    P({ a: [-0.16, 1.12, 0.5], e: [0.12, 0.2, 0.22], hueso: "hombroI", k: 0.12 }),
    // cuello y cabeza
    P({ a: [0, 1.06, 0.68], b: [0, 1.3, 1.02], r1: 0.25, r2: 0.18, hueso: "cuello", k: 0.14 }),
    P({ a: [0, 1.43, 1.12], e: [0.24, 0.21, 0.25], hueso: "cabeza", k: 0.1, manchas: 0.7, vientre: undefined }),
    P({ a: [0, 1.34, 1.2], e: [0.27, 0.15, 0.19], hueso: "cabeza", k: 0.1, manchas: 0.5, vientre: undefined }),
    P({ a: [0, 1.36, 1.36], e: [0.14, 0.1, 0.14], hueso: "cabeza", k: 0.08, manchas: 0.2, color: leon ? "#d8b07a" : "#e2b25c" }),
    P({ a: [0, 1.41, 1.48], e: [0.055, 0.04, 0.04], hueso: "cabeza", k: 0.03, color: "#2a1712", manchas: 0 }),
    P({ a: [0, 1.48, 1.27], e: [0.15, 0.05, 0.08], hueso: "cabeza", k: 0.08, manchas: 0.6 }),
    P({ a: [0.17, 1.57, 1.02], e: [0.06, 0.07, 0.03], hueso: "cabeza", k: 0.04, manchas: 0, color: leon ? "#8a5a2c" : "#3a2412" }),
    P({ a: [-0.17, 1.57, 1.02], e: [0.06, 0.07, 0.03], hueso: "cabeza", k: 0.04, manchas: 0, color: leon ? "#8a5a2c" : "#3a2412" }),
    // cuencas de ojos
    { a: [0.12, 1.45, 1.33], e: [0.05, 0.035, 0.05], hueso: "cabeza", color: base, resta: true, k: 0.03 },
    { a: [-0.12, 1.45, 1.33], e: [0.05, 0.035, 0.05], hueso: "cabeza", color: base, resta: true, k: 0.03 },
    // cola
    P({ a: [0, 1.0, -1.0], b: [0, 0.92, -1.42], r1: 0.085, r2: 0.07, hueso: "cola1", k: 0.06 }),
    P({ a: [0, 0.92, -1.42], b: [0, 0.76, -1.7], r1: 0.07, r2: 0.06, hueso: "cola2", k: 0.04 }),
    P({ a: [0, 0.76, -1.7], b: [0, 0.56, -1.9], r1: 0.06, r2: 0.05, hueso: "cola3", k: 0.04 }),
    P({ a: [0, 0.56, -1.9], b: [0, 0.38, -2.02], r1: 0.05, r2: 0.045, hueso: "cola4", k: 0.04 }),
    P({ a: [0, 0.38, -2.02], b: [0, 0.24, -2.06], r1: 0.045, r2: 0.04, hueso: "cola5", k: 0.03, color: leon ? base : "#20150c" }),
  ];
  for (const s of [1, -1]) {
    const l = s > 0 ? "D" : "I";
    cuerpo.push(
      // pata trasera
      P({ a: [0.2 * s, 0.95, -0.82], b: [0.23 * s, 0.56, -0.58], r1: 0.2, r2: 0.105, hueso: "muslo" + l, k: 0.1 }),
      P({ a: [0.23 * s, 0.56, -0.58], b: [0.23 * s, 0.26, -0.86], r1: 0.095, r2: 0.065, hueso: "rodilla" + l, k: 0.05 }),
      P({ a: [0.23 * s, 0.26, -0.86], b: [0.23 * s, 0.06, -0.8], r1: 0.065, r2: 0.06, hueso: "corvejon" + l, k: 0.04 }),
      P({ a: [0.23 * s, 0.05, -0.74], e: [0.085, 0.055, 0.11], hueso: "corvejon" + l, k: 0.04, manchas: 0.3 }),
      // pata delantera
      P({ a: [0.22 * s, 0.98, 0.5], b: [0.24 * s, 0.6, 0.38], r1: 0.17, r2: 0.11, hueso: "hombro" + l, k: 0.1 }),
      P({ a: [0.24 * s, 0.6, 0.38], b: [0.24 * s, 0.17, 0.5], r1: 0.1, r2: 0.07, hueso: "codo" + l, k: 0.05 }),
      P({ a: [0.24 * s, 0.17, 0.5], b: [0.24 * s, 0.06, 0.56], r1: 0.07, r2: 0.065, hueso: "muneca" + l, k: 0.04 }),
      P({ a: [0.24 * s, 0.055, 0.62], e: [0.095, 0.06, 0.12], hueso: "muneca" + l, k: 0.04, manchas: 0.3 }),
    );
  }
  if (leon) {
    const melena = (a: V3, e: V3, hueso: string): Prim => ({ a, e, hueso, color: "#6b3a17", k: 0.16, ruido: [0.07, 9], manchas: 1 });
    cuerpo.push(
      melena([0, 1.32, 0.88], [0.44, 0.5, 0.36], "cuello"),
      melena([0, 1.48, 1.0], [0.4, 0.38, 0.26], "cabeza"),
      melena([0, 1.08, 0.66], [0.32, 0.42, 0.3], "pecho"),
      melena([0, 1.2, 0.5], [0.36, 0.36, 0.32], "pecho"),
      { a: [0, 0.22, -2.06], e: [0.09, 0.12, 0.09], hueso: "cola5", color: "#4a2810", k: 0.03, ruido: [0.025, 18] },
    );
  }
  const mandibula: Prim[] = [
    { a: [0, 1.26, 1.32], e: [0.12, 0.055, 0.15], hueso: "mandibula", color: leon ? "#e3c89a" : "#efe0c2", k: 0.05 },
    { a: [0, 1.25, 1.22], e: [0.16, 0.06, 0.12], hueso: "mandibula", color: leon ? "#e3c89a" : "#efe0c2", k: 0.05 },
  ];
  return { cuerpo, mandibula };
};

export const crearFelino = (leon: boolean): Rig => {
  const defs = HUESOS_FELINO();
  const { cuerpo, mandibula } = primsFelino(leon);
  const piel = materialPiel(leon ? { vetas: 0.9, sheen: "#ffd9a0" } : { rosetas: true, sheen: "#ffe0a8" });
  return montar(
    defs,
    [
      { prims: cuerpo, h: 0.022, material: piel },
      { prims: mandibula, h: 0.014, material: piel, rigida: "mandibula" },
    ],
    (h, at) => {
      const iris = leon ? "#e0a23a" : "#f2c230";
      ojo(h.cabeza, at.cabeza, [0.12, 1.45, 1.32], iris, 0.036);
      ojo(h.cabeza, at.cabeza, [-0.12, 1.45, 1.32], iris, 0.036);
      // boca: interior oscuro, lengua y colmillos
      const oscuro = new THREE.MeshStandardMaterial({ color: "#2a0606", roughness: 0.6 });
      const diente = new THREE.MeshPhysicalMaterial({ color: "#f6f0e2", roughness: 0.25, clearcoat: 1 });
      pegar(h.cabeza, at.cabeza, new THREE.SphereGeometry(1, 20, 14), oscuro, [0, 1.29, 1.27], [0, 0, 0], [0.11, 0.06, 0.16]);
      pegar(h.mandibula, at.mandibula, new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: "#b3404c", roughness: 0.5 }), [0, 1.29, 1.28], [0, 0, 0], [0.08, 0.025, 0.12]);
      for (const s of [1, -1]) {
        pegar(h.cabeza, at.cabeza, new THREE.ConeGeometry(0.018, 0.08, 10), diente, [0.065 * s, 1.27, 1.41], [Math.PI, 0, 0]);
        pegar(h.mandibula, at.mandibula, new THREE.ConeGeometry(0.015, 0.06, 10), diente, [0.055 * s, 1.31, 1.39]);
      }
      // bigotes
      const bigote = new THREE.MeshBasicMaterial({ color: "#f5efe5", transparent: true, opacity: 0.8 });
      for (const s of [1, -1])
        for (let k = 0; k < 4; k++) {
          const g = new THREE.CylinderGeometry(0.0025, 0.0012, 0.32, 4);
          g.translate(0, 0.16, 0);
          pegar(h.cabeza, at.cabeza, g, bigote, [0.09 * s, 1.37 - k * 0.015, 1.43], [0.1 + k * 0.08, 0, -s * (1.25 + k * 0.1)]);
        }
    },
  );
};

/** Pose del felino en el instante t. paso: 0 quieto … 1 caminata; rugir 0..1; agazapar 0..1 */
export const animarFelino = (r: Rig, t: number, o: { paso: number; frecuencia?: number; rugir?: number; agazapar?: number; mirar?: number }) => {
  const h = r.h;
  const f = o.frecuencia ?? 1.15;
  const ph = t * f * Math.PI * 2;
  const p = o.paso;
  const rug = o.rugir ?? 0;
  const ag = o.agazapar ?? 0;
  // pata: fase 0..1; apoyo hasta 0.62, vuelo después
  const pata = (fase: number) => {
    const u = (((ph / (Math.PI * 2) + fase) % 1) + 1) % 1;
    const apoyo = u < 0.62;
    const s = apoyo ? u / 0.62 : (u - 0.62) / 0.38;
    const balanceo = apoyo ? 1 - 2 * s : -1 + 2 * ease(s);
    const flex = apoyo ? 0.08 * Math.sin(s * Math.PI) : Math.sin(s * Math.PI);
    return { balanceo, flex };
  };
  const lado = (l: string, faseT: number, faseD: number) => {
    const tr = pata(faseT);
    const de = pata(faseD);
    // trasera: muslo hacia adelante (−x) en vuelo, rodilla y corvejón se pliegan
    h["muslo" + l].rotation.x = -tr.balanceo * 0.42 * p + ag * 0.55;
    h["rodilla" + l].rotation.x = tr.flex * 0.7 * p - ag * 0.9;
    h["corvejon" + l].rotation.x = -tr.flex * 0.5 * p + ag * 0.45;
    // delantera: hombro y codo; la muñeca se dobla hacia atrás en vuelo
    h["hombro" + l].rotation.x = -de.balanceo * 0.45 * p - ag * 0.25;
    h["codo" + l].rotation.x = -de.flex * 0.35 * p + ag * 0.55;
    h["muneca" + l].rotation.x = de.flex * 1.1 * p - ag * 0.3;
  };
  lado("D", 0.0, 0.62);
  lado("I", 0.5, 0.12);
  // cuerpo: rebote doble por ciclo, balanceo lateral, cabeza estabilizada
  const rebote = Math.cos(ph * 2) * 0.035 * p;
  h.raiz.position.y = 0.98 + rebote - ag * 0.22;
  h.raiz.rotation.z = Math.sin(ph) * 0.05 * p;
  h.raiz.rotation.x = ag * 0.05;
  h.cadera.rotation.y = Math.sin(ph) * 0.1 * p;
  h.cadera.rotation.z = -Math.sin(ph) * 0.06 * p;
  h.lomo.rotation.y = -Math.sin(ph) * 0.05 * p;
  h.pecho.rotation.y = -Math.sin(ph + 0.4) * 0.06 * p;
  h.pecho.rotation.x = Math.sin(ph * 2) * 0.025 * p - rug * 0.08;
  const respira = Math.sin(t * 2.2) * 0.012;
  h.pecho.scale.setScalar(1 + respira + rug * 0.04);
  h.cuello.rotation.x = -rebote * 1.2 - 0.05 - rug * 0.25 + ag * 0.2;
  h.cuello.rotation.y = Math.sin(ph + 0.6) * 0.05 * p + (o.mirar ?? 0) * 0.5;
  h.cabeza.rotation.x = rebote * 1.5 - rug * 0.35 + ag * 0.15;
  h.cabeza.rotation.z = Math.sin(t * 11) * 0.03 * rug;
  h.cabeza.rotation.y = (o.mirar ?? 0) * 0.3;
  h.mandibula.rotation.x = rug * 0.62 + Math.sin(t * 2.2) * 0.01;
  // cola con retardo en cadena
  ["cola1", "cola2", "cola3", "cola4", "cola5"].forEach((c, i) => {
    h[c].rotation.y = Math.sin(t * 2.1 - i * 0.55 + ph * 0.3) * (0.12 + i * 0.05) * (0.6 + 0.4 * p);
    h[c].rotation.x = -0.1 + Math.sin(t * 1.4 - i * 0.5) * 0.06 - rug * 0.05;
  });
};

/* =====================================================================
   GUERRERO VIKINGO (original) — mira hacia +z, ≈ 2.45 de alto
   ===================================================================== */
const HUESOS_VIKINGO = (): DefHueso[] => {
  const d: DefHueso[] = [
    { n: "raiz", p: null, at: [0, 1.12, 0] },
    { n: "lomo", p: "raiz", at: [0, 1.38, 0] },
    { n: "pecho", p: "lomo", at: [0, 1.68, 0] },
    { n: "cuello", p: "pecho", at: [0, 2.0, 0.0] },
    { n: "cabeza", p: "cuello", at: [0, 2.14, 0.02] },
    { n: "mandibula", p: "cabeza", at: [0, 2.12, 0.06] },
  ];
  for (const [s, l] of [[1, "D"], [-1, "I"]] as const) {
    d.push(
      { n: "clav" + l, p: "pecho", at: [0.12 * s, 1.9, 0] },
      { n: "brazo" + l, p: "clav" + l, at: [0.42 * s, 1.88, 0] },
      { n: "antebrazo" + l, p: "brazo" + l, at: [0.5 * s, 1.47, 0] },
      { n: "mano" + l, p: "antebrazo" + l, at: [0.53 * s, 1.1, 0.03] },
      { n: "muslo" + l, p: "raiz", at: [0.17 * s, 1.08, 0] },
      { n: "pierna" + l, p: "muslo" + l, at: [0.19 * s, 0.6, 0.02] },
      { n: "pie" + l, p: "pierna" + l, at: [0.2 * s, 0.12, 0] },
    );
  }
  return d;
};

const primsVikingo = () => {
  const piel = "#c4855c", tunica = "#4F2683", oro = "#d9a520", cuero = "#5a3519", pant = "#2b2433", pelo = "#c4621d", fur = "#7b6a58", venda = "#a99b86";
  const cuerpo: Prim[] = [
    { a: [0, 1.1, 0], e: [0.3, 0.22, 0.2], hueso: "raiz", color: pant, k: 0.1 },
    { a: [0, 1.36, 0.02], e: [0.3, 0.28, 0.23], hueso: "lomo", color: tunica, k: 0.14 },
    { a: [0, 1.7, 0.03], e: [0.42, 0.3, 0.27], hueso: "pecho", color: tunica, k: 0.14 },
    { a: [0, 1.62, 0.18], e: [0.3, 0.2, 0.12], hueso: "pecho", color: tunica, k: 0.12 },
    // falda de la túnica y cinturón
    { a: [0, 1.02, 0], e: [0.35, 0.2, 0.27], hueso: "raiz", color: tunica, k: 0.08 },
    { a: [0, 1.2, 0.01], e: [0.32, 0.055, 0.25], hueso: "lomo", color: cuero, k: 0.03 },
    { a: [0, 0.86, 0], e: [0.355, 0.035, 0.275], hueso: "raiz", color: oro, k: 0.03 },
    // capa de piel sobre los hombros
    { a: [0, 1.95, -0.06], e: [0.5, 0.16, 0.28], hueso: "pecho", color: fur, k: 0.12, ruido: [0.05, 11] },
    { a: [0, 1.6, -0.22], e: [0.42, 0.42, 0.1], hueso: "pecho", color: fur, k: 0.12, ruido: [0.04, 10] },
    // cuello y cabeza
    { a: [0, 1.95, 0.0], b: [0, 2.15, 0.02], r1: 0.12, r2: 0.11, hueso: "cuello", color: piel, k: 0.06 },
    { a: [0, 2.27, 0.03], e: [0.165, 0.2, 0.185], hueso: "cabeza", color: piel, k: 0.06 },
    { a: [0, 2.26, 0.2], e: [0.035, 0.06, 0.05], hueso: "cabeza", color: "#c98c6a", k: 0.03 },
    { a: [0, 2.35, 0.16], e: [0.14, 0.035, 0.05], hueso: "cabeza", color: piel, k: 0.04 },
    { a: [0.165, 2.26, 0.02], e: [0.03, 0.06, 0.04], hueso: "cabeza", color: piel, k: 0.03 },
    { a: [-0.165, 2.26, 0.02], e: [0.03, 0.06, 0.04], hueso: "cabeza", color: piel, k: 0.03 },
    { a: [0, 2.3, -0.09], e: [0.18, 0.2, 0.14], hueso: "cabeza", color: pelo, k: 0.05, ruido: [0.03, 16] },
    { a: [0, 2.21, 0.19], e: [0.11, 0.025, 0.035], hueso: "cabeza", color: pelo, k: 0.03, ruido: [0.01, 30] },
    { a: [0.07, 2.31, 0.17], e: [0.04, 0.03, 0.03], hueso: "cabeza", color: piel, resta: true, k: 0.02 },
    { a: [-0.07, 2.31, 0.17], e: [0.04, 0.03, 0.03], hueso: "cabeza", color: piel, resta: true, k: 0.02 },
  ];
  for (const s of [1, -1]) {
    const l = s > 0 ? "D" : "I";
    cuerpo.push(
      { a: [0.34 * s, 1.86, 0], e: [0.17, 0.15, 0.16], hueso: "brazo" + l, color: tunica, k: 0.1 },
      { a: [0.42 * s, 1.86, 0], b: [0.5 * s, 1.47, 0], r1: 0.125, r2: 0.1, hueso: "brazo" + l, color: piel, k: 0.06 },
      { a: [0.5 * s, 1.47, 0], b: [0.53 * s, 1.12, 0.03], r1: 0.1, r2: 0.075, hueso: "antebrazo" + l, color: piel, k: 0.05 },
      { a: [0.51 * s, 1.36, 0.01], b: [0.53 * s, 1.17, 0.03], r1: 0.1, r2: 0.088, hueso: "antebrazo" + l, color: cuero, k: 0.02 },
      { a: [0.535 * s, 1.03, 0.04], e: [0.065, 0.085, 0.06], hueso: "mano" + l, color: piel, k: 0.04 },
      { a: [0.17 * s, 1.08, 0], b: [0.19 * s, 0.6, 0.02], r1: 0.155, r2: 0.11, hueso: "muslo" + l, color: pant, k: 0.07 },
      { a: [0.19 * s, 0.6, 0.02], b: [0.2 * s, 0.16, 0], r1: 0.11, r2: 0.08, hueso: "pierna" + l, color: venda, k: 0.05, ruido: [0.008, 40] },
      { a: [0.2 * s, 0.2, 0], e: [0.11, 0.07, 0.11], hueso: "pierna" + l, color: fur, k: 0.04, ruido: [0.02, 22] },
      { a: [0.2 * s, 0.06, 0.07], e: [0.09, 0.07, 0.17], hueso: "pie" + l, color: cuero, k: 0.05 },
    );
  }
  const barba: Prim[] = [
    { a: [0, 2.1, 0.13], e: [0.16, 0.14, 0.09], hueso: "mandibula", color: pelo, k: 0.06, ruido: [0.025, 20] },
    { a: [0, 1.98, 0.16], e: [0.1, 0.12, 0.06], hueso: "mandibula", color: pelo, k: 0.06, ruido: [0.02, 20] },
    { a: [0.04, 1.86, 0.17], b: [0.035, 1.72, 0.18], r1: 0.03, r2: 0.022, hueso: "mandibula", color: pelo, k: 0.02, ruido: [0.006, 50] },
    { a: [-0.04, 1.86, 0.17], b: [-0.035, 1.72, 0.18], r1: 0.03, r2: 0.022, hueso: "mandibula", color: pelo, k: 0.02, ruido: [0.006, 50] },
  ];
  return { cuerpo, barba };
};

const texturaEscudo = () => {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const c = cv.getContext("2d")!;
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i % 2 ? "#4a2a8c" : "#3e2277";
    c.fillRect(i * 64, 0, 64, 512);
    c.fillStyle = "rgba(0,0,0,0.35)";
    c.fillRect(i * 64, 0, 3, 512);
  }
  c.strokeStyle = "#ffc62f";
  c.lineWidth = 26;
  c.beginPath();
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    c.moveTo(256, 256);
    c.lineTo(256 + Math.cos(a) * 250, 256 + Math.sin(a) * 250);
  }
  c.stroke();
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`;
    c.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 12, 1);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export const crearVikingo = (): Rig => {
  const defs = HUESOS_VIKINGO();
  const { cuerpo, barba } = primsVikingo();
  const mat = materialPiel({ sheen: "#ffe6cc", rough: 0.75 });
  return montar(
    defs,
    [
      { prims: cuerpo, h: 0.02, material: mat },
      { prims: barba, h: 0.014, material: materialPiel({ vetas: 0, sheen: "#ffb070" }), rigida: "mandibula" },
    ],
    (h, at) => {
      const acero = new THREE.MeshStandardMaterial({ color: "#c9ced6", metalness: 1, roughness: 0.28 });
      const oro = new THREE.MeshStandardMaterial({ color: "#e0aa2a", metalness: 1, roughness: 0.3 });
      const marfil = new THREE.MeshPhysicalMaterial({ color: "#ece1c8", roughness: 0.45, clearcoat: 0.6 });
      ojo(h.cabeza, at.cabeza, [0.068, 2.305, 0.185], "#6fc8ff", 0.03);
      ojo(h.cabeza, at.cabeza, [-0.068, 2.305, 0.185], "#6fc8ff", 0.03);
      // casco
      pegar(h.cabeza, at.cabeza, new THREE.SphereGeometry(0.205, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), acero, [0, 2.3, 0.02], [0, 0, 0], [1, 1.05, 1.07]);
      pegar(h.cabeza, at.cabeza, new THREE.TorusGeometry(0.205, 0.022, 10, 48), oro, [0, 2.3, 0.02], [Math.PI / 2, 0, 0], [1, 1.07, 1]);
      pegar(h.cabeza, at.cabeza, new THREE.BoxGeometry(0.035, 0.17, 0.03), acero, [0, 2.26, 0.235]);
      pegar(h.cabeza, at.cabeza, new THREE.TorusGeometry(0.21, 0.014, 8, 40, Math.PI), oro, [0, 2.3, 0.02], [0, Math.PI / 2, 0]);
      for (const s of [1, -1]) {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 14; i++) {
          const k = i / 14;
          pts.push(new THREE.Vector3(s * (0.18 + k * 0.32), 2.36 + Math.sin(k * 2.2) * 0.33 - k * k * 0.05, 0.02 + k * 0.1));
        }
        const curva = new THREE.CatmullRomCurve3(pts);
        const g = new THREE.TubeGeometry(curva, 40, 0.06, 16, false);
        const pa = g.getAttribute("position") as THREE.BufferAttribute;
        const c = new THREE.Vector3(), v = new THREE.Vector3();
        for (let i = 0; i < pa.count; i++) {
          const seg = Math.floor(i / 17) / 40;
          curva.getPointAt(Math.min(1, seg), c);
          v.set(pa.getX(i), pa.getY(i), pa.getZ(i)).sub(c).multiplyScalar(1 - seg * 0.93).add(c);
          pa.setXYZ(i, v.x, v.y, v.z);
        }
        g.computeVertexNormals();
        pegar(h.cabeza, at.cabeza, g, marfil, [0, 0, 0]);
        pegar(h.cabeza, at.cabeza, new THREE.TorusGeometry(0.06, 0.016, 8, 20), oro, [s * 0.2, 2.38, 0.03], [0, Math.PI / 2, 0.4 * s]);
      }
      // escudo en la mano izquierda
      const escudo = new THREE.Group();
      const tabla = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 64), [
        new THREE.MeshStandardMaterial({ color: "#3b2414", roughness: 0.8 }),
        new THREE.MeshStandardMaterial({ map: texturaEscudo(), roughness: 0.7 }),
        new THREE.MeshStandardMaterial({ color: "#2a1a10", roughness: 0.9 }),
      ]);
      const umbo = new THREE.Mesh(new THREE.SphereGeometry(0.14, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), acero);
      umbo.position.y = 0.025;
      const aro = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.03, 10, 64), acero);
      aro.rotation.x = Math.PI / 2;
      escudo.add(tabla, umbo, aro);
      for (let k = 0; k < 10; k++) {
        const rem = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), oro);
        const a = (k / 10) * Math.PI * 2;
        rem.position.set(Math.cos(a) * 0.55, 0.03, Math.sin(a) * 0.55);
        escudo.add(rem);
      }
      escudo.position.set(-0.55 - at.manoI[0] - 0.08, 1.05 - at.manoI[1], 0.18 - at.manoI[2]);
      escudo.rotation.set(Math.PI / 2, 0, 0);
      escudo.traverse((o) => ((o as THREE.Mesh).castShadow = true));
      escudo.name = "escudo";
      h.manoI.add(escudo);
      // hacha en la mano derecha
      const hacha = new THREE.Group();
      const mango = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.25, 12), new THREE.MeshStandardMaterial({ color: "#4a2c14", roughness: 0.7 }));
      mango.position.y = 0.3;
      const forro = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.28, 12), new THREE.MeshStandardMaterial({ color: "#2b1a0e", roughness: 0.9 }));
      forro.position.y = 0;
      const forma = new THREE.Shape();
      forma.moveTo(0, 0.1);
      forma.quadraticCurveTo(0.18, 0.14, 0.3, 0.3);
      forma.quadraticCurveTo(0.36, 0.05, 0.3, -0.24);
      forma.quadraticCurveTo(0.16, -0.05, 0, -0.08);
      forma.lineTo(0, 0.1);
      const hoja = new THREE.Mesh(
        new THREE.ExtrudeGeometry(forma, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 24 }),
        acero,
      );
      hoja.position.set(0.02, 0.8, -0.0125);
      hacha.add(mango, forro, hoja);
      hacha.position.set(0, -0.04, 0.03);
      hacha.rotation.set(Math.PI / 2, -Math.PI / 2, 0);
      hacha.traverse((o) => ((o as THREE.Mesh).castShadow = true));
      h.manoD.add(hacha);
    },
  );
};

/** Pose del vikingo. avanza 0..1 (caminando), guardia 0..1, golpe 0..1 (hacha en alto), grito 0..1 */
export const animarVikingo = (r: Rig, t: number, o: { avanza: number; guardia: number; golpe: number; grito: number }) => {
  const h = r.h;
  const ph = t * 1.6 * Math.PI * 2;
  const w = o.avanza;
  const g = o.guardia;
  const resp = Math.sin(t * 2.0);
  // piernas: caminar + postura de combate (piernas abiertas y flexionadas)
  for (const [s, l, fase] of [[1, "D", 0], [-1, "I", Math.PI]] as const) {
    const sw = Math.sin(ph + fase);
    const lev = Math.max(0, Math.sin(ph + fase + Math.PI / 2));
    h["muslo" + l].rotation.x = -sw * 0.5 * w - g * (s > 0 ? 0.35 : -0.25);
    h["muslo" + l].rotation.z = s * g * 0.18;
    h["pierna" + l].rotation.x = lev * 0.9 * w + g * (s > 0 ? 0.55 : 0.2);
    h["pie" + l].rotation.x = -lev * 0.3 * w - g * (s > 0 ? 0.2 : 0.0);
  }
  h.raiz.position.y = 1.12 - Math.abs(Math.cos(ph)) * 0.04 * w + Math.abs(Math.sin(ph)) * 0.02 * w - g * 0.13 + resp * 0.006;
  h.raiz.rotation.y = Math.sin(ph) * 0.1 * w - g * 0.25;
  h.raiz.rotation.z = Math.sin(ph) * 0.03 * w;
  h.lomo.rotation.y = -Math.sin(ph) * 0.08 * w + g * 0.1;
  h.lomo.rotation.x = g * 0.12 - o.grito * 0.05;
  h.pecho.rotation.x = g * 0.05 - o.grito * 0.15 + resp * 0.015;
  h.pecho.rotation.y = -Math.sin(ph) * 0.1 * w + g * 0.12 - o.golpe * 0.25;
  h.pecho.scale.setScalar(1 + resp * 0.012 + o.grito * 0.03);
  h.cuello.rotation.x = -g * 0.1 - o.grito * 0.2;
  h.cabeza.rotation.x = -o.grito * 0.25 + Math.sin(ph * 2) * 0.03 * w;
  h.cabeza.rotation.y = g * 0.12;
  h.cabeza.rotation.z = Math.sin(t * 13) * 0.02 * o.grito;
  h.mandibula.rotation.x = o.grito * 0.45;
  // brazo del escudo: al frente en guardia
  h.brazoI.rotation.x = Math.sin(ph) * 0.35 * w - g * 0.95;
  h.brazoI.rotation.z = -0.12 - g * 0.15;
  h.antebrazoI.rotation.x = -0.25 - g * 0.9;
  h.antebrazoI.rotation.y = -g * 0.5;
  // brazo del hacha: balanceo, guardia baja y golpe en alto
  const golpe = o.golpe;
  h.brazoD.rotation.x = -Math.sin(ph) * 0.35 * w - g * 0.35 * (1 - golpe) - golpe * 2.7;
  h.brazoD.rotation.z = 0.15 + g * 0.2 - golpe * 0.25;
  h.antebrazoD.rotation.x = -0.35 - g * 0.6 * (1 - golpe) - golpe * 0.5;
  h.manoD.rotation.x = -golpe * 0.3;
  h.clavD.rotation.z = golpe * 0.15;
  h.clavI.rotation.z = -g * 0.05;
  // el escudo se mantiene de frente aunque el brazo rote
  const esc = h.manoI.getObjectByName("escudo");
  if (esc) esc.rotation.set(Math.PI / 2 - (h.brazoI.rotation.x + h.antebrazoI.rotation.x) - 0.15, 0, 0.2);
};

/* ---------- componentes ---------- */
export const Jaguar3D: React.FC<{ t: number; paso: number; rugir?: number; agazapar?: number; frecuencia?: number }> = (p) => {
  const rig = useMemo(() => crearFelino(false), []);
  animarFelino(rig, p.t, { paso: p.paso, rugir: p.rugir, agazapar: p.agazapar, frecuencia: p.frecuencia });
  return <primitive object={rig.grupo} />;
};

export const Leon3D: React.FC<{ t: number; paso: number; rugir?: number; agazapar?: number; mirar?: number }> = (p) => {
  const rig = useMemo(() => crearFelino(true), []);
  animarFelino(rig, p.t, { paso: p.paso, rugir: p.rugir, agazapar: p.agazapar, frecuencia: 1.0, mirar: p.mirar });
  return <primitive object={rig.grupo} />;
};

export const Vikingo3D: React.FC<{ t: number; avanza: number; guardia: number; golpe: number; grito: number }> = (p) => {
  const rig = useMemo(() => crearVikingo(), []);
  animarVikingo(rig, p.t, p);
  return <primitive object={rig.grupo} />;
};

export { cl, ease };
