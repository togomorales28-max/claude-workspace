// Modelado orgánico por campos de distancia (SDF) + malla con "surface nets" + piel con esqueleto.
// Todo procedural y original: cada criatura es una sola superficie suave, deformada por huesos.
import * as THREE from "three";

export type V3 = [number, number, number];

/* ---------- ruido ---------- */
const hash = (x: number, y: number, z: number) => {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const sm = (t: number) => t * t * (3 - 2 * t);
export const ruido3 = (x: number, y: number, z: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return (
    l(
      l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), xf), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), xf), yf),
      l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), xf), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), xf), yf),
      zf,
    ) *
      2 -
    1
  );
};
const fbm = (x: number, y: number, z: number) => ruido3(x, y, z) * 0.65 + ruido3(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.35;

/* ---------- primitivas ---------- */
export type Prim = {
  /** cono redondeado (a→b, radios r1→r2) o elipsoide (centro a, radios e) */
  a: V3;
  b?: V3;
  r1?: number;
  r2?: number;
  e?: V3;
  hueso: string;
  color: string;
  k?: number; // suavidad de la unión
  resta?: boolean; // tallar (ojos, boca)
  ruido?: [number, number]; // amplitud, frecuencia (pelaje, melena)
  manchas?: number; // 0..1 máscara de rosetas
  vientre?: string; // color más claro bajo el cuerpo
};

const sdRoundCone = (px: number, py: number, pz: number, a: V3, b: V3, r1: number, r2: number) => {
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2];
  const l2 = bax * bax + bay * bay + baz * baz;
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  const pax = px - a[0], pay = py - a[1], paz = pz - a[2];
  const y = pax * bax + pay * bay + paz * baz;
  const z = y - l2;
  const xx = pax * l2 - bax * y, xy = pay * l2 - bay * y, xz = paz * l2 - baz * y;
  const x2 = xx * xx + xy * xy + xz * xz;
  const y2 = y * y * l2;
  const z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
};

const sdElipsoide = (px: number, py: number, pz: number, c: V3, e: V3) => {
  const x = px - c[0], y = py - c[1], z = pz - c[2];
  const k0 = Math.sqrt((x / e[0]) ** 2 + (y / e[1]) ** 2 + (z / e[2]) ** 2);
  const k1 = Math.sqrt((x / (e[0] * e[0])) ** 2 + (y / (e[1] * e[1])) ** 2 + (z / (e[2] * e[2])) ** 2);
  return k1 === 0 ? -Math.min(...e) : (k0 * (k0 - 1)) / k1;
};

export const dPrim = (p: Prim, x: number, y: number, z: number) => {
  let d = p.e ? sdElipsoide(x, y, z, p.a, p.e) : sdRoundCone(x, y, z, p.a, p.b!, p.r1!, p.r2 ?? p.r1!);
  if (p.ruido) d -= p.ruido[0] * fbm(x * p.ruido[1], y * p.ruido[1], z * p.ruido[1]);
  return d;
};

const caja = (p: Prim): [V3, V3] => {
  const m = (p.ruido?.[0] ?? 0) + (p.k ?? 0.06) + 0.02;
  if (p.e) return [[p.a[0] - p.e[0] - m, p.a[1] - p.e[1] - m, p.a[2] - p.e[2] - m], [p.a[0] + p.e[0] + m, p.a[1] + p.e[1] + m, p.a[2] + p.e[2] + m]];
  const r = Math.max(p.r1!, p.r2 ?? p.r1!) + m;
  const b = p.b!;
  return [
    [Math.min(p.a[0], b[0]) - r, Math.min(p.a[1], b[1]) - r, Math.min(p.a[2], b[2]) - r],
    [Math.max(p.a[0], b[0]) + r, Math.max(p.a[1], b[1]) + r, Math.max(p.a[2], b[2]) + r],
  ];
};

const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

/** Campo completo: unión suave de las primitivas y luego tallado de las restas. */
export const campo = (prims: Prim[]) => {
  const suma = prims.filter((p) => !p.resta).map((p) => ({ p, c: caja(p) }));
  const resta = prims.filter((p) => p.resta);
  return (x: number, y: number, z: number) => {
    let d = 1e9;
    for (const { p, c } of suma) {
      const lb = Math.max(c[0][0] - x, x - c[1][0], c[0][1] - y, y - c[1][1], c[0][2] - z, z - c[1][2], 0);
      if (lb > d + (p.k ?? 0.06)) continue;
      const di = dPrim(p, x, y, z);
      d = d > 1e8 ? di : smin(d, di, p.k ?? 0.06);
    }
    for (const p of resta) d = smax(d, -dPrim(p, x, y, z), p.k ?? 0.03);
    return d;
  };
};

/* ---------- surface nets ---------- */
export const mallar = (f: (x: number, y: number, z: number) => number, min: V3, max: V3, h: number) => {
  const nx = Math.ceil((max[0] - min[0]) / h) + 1;
  const ny = Math.ceil((max[1] - min[1]) / h) + 1;
  const nz = Math.ceil((max[2] - min[2]) / h) + 1;
  const v = new Float32Array(nx * ny * nz);
  const I = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[I(i, j, k)] = f(min[0] + i * h, min[1] + j * h, min[2] + k * h);
  const celda = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [];
  const esquinas = [
    [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
  ];
  const aristas = [
    [0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const val = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let neg = 0;
        for (let c = 0; c < 8; c++) {
          val[c] = v[I(i + esquinas[c][0], j + esquinas[c][1], k + esquinas[c][2])];
          if (val[c] < 0) neg++;
        }
        if (neg === 0 || neg === 8) continue;
        let sx = 0, sy = 0, sz = 0, n = 0;
        for (const [a, b] of aristas) {
          if (val[a] < 0 === val[b] < 0) continue;
          const t = val[a] / (val[a] - val[b]);
          sx += esquinas[a][0] + (esquinas[b][0] - esquinas[a][0]) * t;
          sy += esquinas[a][1] + (esquinas[b][1] - esquinas[a][1]) * t;
          sz += esquinas[a][2] + (esquinas[b][2] - esquinas[a][2]) * t;
          n++;
        }
        celda[I(i, j, k)] = pos.length / 3;
        pos.push(min[0] + (i + sx / n) * h, min[1] + (j + sy / n) * h, min[2] + (k + sz / n) * h);
      }
  const idx: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idx.push(a, c, b, a, d, c);
    else idx.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const s = v[I(i, j, k)] < 0;
        if (s !== v[I(i + 1, j, k)] < 0) quad(celda[I(i, j - 1, k - 1)], celda[I(i, j, k - 1)], celda[I(i, j, k)], celda[I(i, j - 1, k)], !s);
        if (s !== v[I(i, j + 1, k)] < 0) quad(celda[I(i - 1, j, k - 1)], celda[I(i - 1, j, k)], celda[I(i, j, k)], celda[I(i, j, k - 1)], !s);
        if (s !== v[I(i, j, k + 1)] < 0) quad(celda[I(i - 1, j - 1, k)], celda[I(i, j - 1, k)], celda[I(i, j, k)], celda[I(i - 1, j, k)], !s);
      }
  // normales por gradiente del campo (superficie lisa)
  const nor = new Float32Array(pos.length);
  const e = h * 0.5;
  for (let q = 0; q < pos.length; q += 3) {
    const [x, y, z] = [pos[q], pos[q + 1], pos[q + 2]];
    const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1;
    nor[q] = gx / l;
    nor[q + 1] = gy / l;
    nor[q + 2] = gz / l;
  }
  // orientar triángulos según la normal
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2];
    const cx = uy * wz - uz * wy, cy = uz * wx - ux * wz, cz = ux * wy - uy * wx;
    if (cx * nor[a] + cy * nor[a + 1] + cz * nor[a + 2] < 0) {
      const tmp = idx[t + 1];
      idx[t + 1] = idx[t + 2];
      idx[t + 2] = tmp;
    }
  }
  return { pos: new Float32Array(pos), nor, idx };
};

/* ---------- esqueleto ---------- */
export type DefHueso = { n: string; p: string | null; at: V3 };

export const crearEsqueleto = (defs: DefHueso[]) => {
  const huesos: Record<string, THREE.Bone> = {};
  const at: Record<string, V3> = {};
  for (const d of defs) {
    const b = new THREE.Bone();
    b.name = d.n;
    const pa = d.p ? at[d.p] : [0, 0, 0];
    b.position.set(d.at[0] - pa[0], d.at[1] - pa[1], d.at[2] - pa[2]);
    if (d.p) huesos[d.p].add(b);
    huesos[d.n] = b;
    at[d.n] = d.at;
  }
  return { huesos, at, lista: defs.map((d) => huesos[d.n]) };
};

export type Parte = {
  prims: Prim[];
  h: number;
  material: THREE.Material;
  /** si se indica, la parte es rígida y va pegada a ese hueso */
  rigida?: string;
};

/** Construye una parte: malla SDF con colores, máscara de manchas, posición de reposo y pesos de piel. */
export const construirParte = (parte: Parte, at: Record<string, V3>, nombres: string[]) => {
  const f = campo(parte.prims);
  let min: V3 = [1e9, 1e9, 1e9], max: V3 = [-1e9, -1e9, -1e9];
  for (const p of parte.prims) {
    if (p.resta) continue;
    const [a, b] = caja(p);
    min = [Math.min(min[0], a[0]), Math.min(min[1], a[1]), Math.min(min[2], a[2])];
    max = [Math.max(max[0], b[0]), Math.max(max[1], b[1]), Math.max(max[2], b[2])];
  }
  const { pos, nor, idx } = mallar(f, min, max, parte.h);
  const n = pos.length / 3;
  const col = new Float32Array(n * 3);
  const mask = new Float32Array(n);
  const sIdx = new Uint16Array(n * 4);
  const sW = new Float32Array(n * 4);
  const suma = parte.prims.filter((p) => !p.resta);
  const colores = suma.map((p) => new THREE.Color(p.color));
  const vientres = suma.map((p) => (p.vientre ? new THREE.Color(p.vientre) : null));
  const dist = new Float32Array(suma.length);
  const porHueso = new Map<number, number>();
  const tmp = new THREE.Color();
  for (let q = 0; q < n; q++) {
    const x = pos[q * 3], y = pos[q * 3 + 1], z = pos[q * 3 + 2];
    let dmin = 1e9;
    for (let i = 0; i < suma.length; i++) {
      dist[i] = dPrim(suma[i], x, y, z);
      dmin = Math.min(dmin, dist[i]);
    }
    let cr = 0, cg = 0, cb = 0, cw = 0, mk = 0;
    porHueso.clear();
    for (let i = 0; i < suma.length; i++) {
      const dd = dist[i] - dmin;
      const wc = Math.exp(-dd / 0.012);
      const ny = nor[q * 3 + 1];
      tmp.copy(colores[i]);
      if (vientres[i]) tmp.lerp(vientres[i]!, Math.min(1, Math.max(0, (-ny - 0.15) / 0.55)));
      cr += tmp.r * wc;
      cg += tmp.g * wc;
      cb += tmp.b * wc;
      mk += (suma[i].manchas ?? 0) * wc;
      cw += wc;
      const ws = Math.exp(-dd / ((suma[i].k ?? 0.06) * 0.45 + 0.012));
      const hb = nombres.indexOf(suma[i].hueso);
      porHueso.set(hb, (porHueso.get(hb) ?? 0) + ws);
    }
    col[q * 3] = cr / cw;
    col[q * 3 + 1] = cg / cw;
    col[q * 3 + 2] = cb / cw;
    mask[q] = mk / cw;
    const top = [...porHueso.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const tw = top.reduce((s, x) => s + x[1], 0);
    top.forEach(([hb, w], k) => {
      sIdx[q * 4 + k] = hb;
      sW[q * 4 + k] = w / tw;
    });
  }
  const g = new THREE.BufferGeometry();
  const off = parte.rigida ? at[parte.rigida] : ([0, 0, 0] as V3);
  const p2 = new Float32Array(pos.length);
  for (let q = 0; q < n; q++) for (let c = 0; c < 3; c++) p2[q * 3 + c] = pos[q * 3 + c] - off[c];
  g.setAttribute("position", new THREE.BufferAttribute(p2, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("aRest", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aMask", new THREE.BufferAttribute(mask, 1));
  if (!parte.rigida) {
    g.setAttribute("skinIndex", new THREE.BufferAttribute(sIdx, 4));
    g.setAttribute("skinWeight", new THREE.BufferAttribute(sW, 4));
  }
  g.setIndex(idx);
  return g;
};

/* ---------- materiales ---------- */
/** Pelaje: color por vértice + variación de ruido + rosetas opcionales (en coordenadas de reposo). */
export const materialPiel = (opc: { rosetas?: boolean; vetas?: number; sheen?: string; rough?: number }) => {
  const m = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: opc.rough ?? 0.82,
    metalness: 0,
    sheen: 0.35,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(opc.sheen ?? "#ffe2b0"),
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 aRest;\nattribute float aMask;\nvarying vec3 vRest;\nvarying float vMask;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = aRest;\nvMask = aMask;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vRest;
varying float vMask;
vec3 h33(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vnoise(vec3 p){ vec3 i=floor(p); vec3 f=fract(p); f=f*f*(3.-2.*f);
  float n000=h33(i).x, n100=h33(i+vec3(1,0,0)).x, n010=h33(i+vec3(0,1,0)).x, n110=h33(i+vec3(1,1,0)).x;
  float n001=h33(i+vec3(0,0,1)).x, n101=h33(i+vec3(1,0,1)).x, n011=h33(i+vec3(0,1,1)).x, n111=h33(i+vec3(1,1,1)).x;
  return mix(mix(mix(n000,n100,f.x),mix(n010,n110,f.x),f.y),mix(mix(n001,n101,f.x),mix(n011,n111,f.x),f.y),f.z); }
vec2 worley(vec3 p){ vec3 i=floor(p); vec3 f=fract(p); float d1=8.,d2=8.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z); vec3 o=h33(i+g)*.8+.1; float d=length(g+o-f); if(d<d1){d2=d1;d1=d;}else if(d<d2){d2=d;} }
  return vec2(d1,d2); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{
  float pel = vnoise(vRest*vec3(38.,90.,38.))*.6 + vnoise(vRest*9.)*.4;
  diffuseColor.rgb *= mix(0.82, 1.12, pel);
  ${
    opc.rosetas
      ? `vec3 q = vRest*vec3(8.5,9.5,7.) + (vnoise(vRest*5.)-.5)*.5;
  vec2 w = worley(q);
  float dd = w.x + (vnoise(q*4.)-.5)*.08;
  float anillo = smoothstep(.2,.25,dd) * (1.-smoothstep(.34,.4,dd));
  float rotura = smoothstep(.25,.45, vnoise(q*3.3 + 3.)) ;
  float punto = 1.-smoothstep(.06,.1, length(fract(q*1.9+.3)-.5) - .12*vnoise(q*7.));
  float centro = 1.-smoothstep(.15,.24,dd);
  anillo = max(anillo*rotura, punto*step(.42,dd)*.9);
  vec3 c = diffuseColor.rgb;
  c = mix(c, c*vec3(.78,.58,.38), centro*.6*vMask);
  c = mix(c, vec3(.05,.035,.025), anillo*rotura*vMask);
  diffuseColor.rgb = c;`
      : ""
  }
  ${opc.vetas ? `diffuseColor.rgb *= mix(1., .55 + .7*vnoise(vec3(vRest.x*60., vRest.y*14., vRest.z*60.)), vMask*${opc.vetas.toFixed(2)});` : ""}
}`,
      );
  };
  return m;
};
