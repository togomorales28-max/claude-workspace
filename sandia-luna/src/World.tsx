import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {backOut, CamKey, clamp, easeInOut, easeOut, fbm, lerp, mulberry32, range, sampleKeys, smooth, spring, V3} from './lib';
import {cloudTexture, dotTexture, earthTexture, melonTexture, regolithTexture, soilTexture, strataTexture} from './textures';

export const G_LUNA = 1.62;

// ---------------------------------------------------------------- terreno
const CRATERS = (() => {
  const r = mulberry32(3);
  const out: {x: number; z: number; rad: number}[] = [];
  while (out.length < 90) {
    const c = {x: (r() - 0.5) * 320, z: (r() - 0.5) * 320 - 40, rad: 1.5 + Math.pow(r(), 2.2) * 26};
    if (Math.hypot(c.x, c.z) > c.rad + 9) out.push(c);
  }
  return out;
})();

export const terrainH = (x: number, z: number) => {
  const dist = Math.hypot(x, z);
  const flat = smooth(3, 18, dist);
  let h = fbm(x * 0.025 + 3, z * 0.025, 5) * 4 * flat + fbm(x * 0.45, z * 0.45, 3) * 0.06 * (0.4 + 0.6 * flat);
  for (const c of CRATERS) {
    const d = Math.hypot(x - c.x, z - c.z) / c.rad;
    if (d > 1.8) continue;
    const depth = c.rad * 0.2;
    if (d < 1) h += (d * d - 1) * depth;
    h += Math.exp(-Math.pow((d - 1) / 0.2, 2)) * depth * 0.32;
  }
  return h;
};

// Plano de corte compartido (el "corte transversal" del simulador).
export const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e4);
const CLIP = [clipPlane];

// Profundidad del corte según el tiempo: barridos de escáner entre escenas.
export const cutAt = (t: number) => {
  const sweep = (a: number, b: number, from: number, to: number) => lerp(from, to, easeInOut(range(a, b, t)));
  if (t < 2.7) return null;
  if (t < 3.4) return sweep(2.7, 3.4, 9, 0);
  if (t < 14.6) return 0;
  if (t < 15.4) return sweep(14.6, 15.4, 0, 9);
  if (t < 22.8) return null;
  if (t < 23.6) return sweep(22.8, 23.6, 9, 0);
  if (t < 40.2) return 0;
  if (t < 41.0) return sweep(40.2, 41.0, 0, 9);
  return null;
};

const Terrain = () => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(2, 2, 340, 340);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3);
    const warp = (u: number) => (200 * (u + 8 * u * u * u)) / 9;
    for (let i = 0; i < p.count; i++) {
      const x = warp(p.getX(i)), z = warp(p.getZ(i));
      const h = terrainH(x, z);
      p.setXYZ(i, x, h, z);
      const v = 0.82 + 0.18 * fbm(x * 0.05 + 9, z * 0.05, 3) + 0.06 * fbm(x * 0.9, z * 0.9, 2);
      col[i * 3] = v;
      col[i * 3 + 1] = v * 0.985;
      col[i * 3 + 2] = v * 0.96;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const mat = useMemo(() => {
    const tex = regolithTexture();
    return new THREE.MeshStandardMaterial({
      color: '#a29e98', map: tex, bumpMap: tex, bumpScale: 1.2, roughness: 1, metalness: 0,
      vertexColors: true, clippingPlanes: CLIP, clipShadows: true,
    });
  }, []);
  return <mesh geometry={geo} material={mat} receiveShadow />;
};

// Cara visible del corte: estratos del suelo. Su borde superior sigue al terreno.
const CutFace = ({c}: {c: number | null}) => {
  const {geo, mat} = useMemo(() => {
    const N = 480;
    const g = new THREE.PlaneGeometry(120, 1, N, 1);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) uv.setX(i, p.getX(i) / 3.2);
    const tex = strataTexture();
    const m = new THREE.MeshStandardMaterial({map: tex, roughness: 0.95, side: THREE.DoubleSide});
    return {geo: g, mat: m};
  }, []);
  if (c === null) return null;
  const p = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const half = p.count / 2;
  for (let i = 0; i < half; i++) {
    const x = p.getX(i);
    const top = terrainH(x, c) - 0.002;
    p.setY(i, top);
    p.setY(i + half, top - 3.2);
    uv.setY(i, 1);
    uv.setY(i + half, 1 - 3.2 / 0.85);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return <mesh geometry={geo} material={mat} position={[0, 0, c]} receiveShadow />;
};

// Línea luminosa del escáner que recorre el corte.
const ScanLine = ({c, t}: {c: number | null; t: number}) => {
  const {lineObj, line, curtain, lmat, cmat} = useMemo(() => {
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(241 * 3), 3));
    const cg = new THREE.PlaneGeometry(60, 1, 240, 1);
    const cvs = document.createElement('canvas');
    cvs.width = 4;
    cvs.height = 256;
    const ctx = cvs.getContext('2d')!;
    const gr = ctx.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, 'rgba(80,220,255,0)');
    gr.addColorStop(1, 'rgba(80,220,255,0.9)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 4, 256);
    const tex = new THREE.CanvasTexture(cvs);
    const lm = new THREE.LineBasicMaterial({color: '#9ff3ff', transparent: true});
    return {
      lineObj: new THREE.Line(lg, lm), line: lg, curtain: cg,
      lmat: lm,
      cmat: new THREE.MeshBasicMaterial({map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide}),
    };
  }, []);
  const active = [2.7, 14.6, 22.8, 40.2].some((a) => t > a - 0.05 && t < a + 0.95);
  if (c === null || !active) return null;
  const fade = Math.min(...[2.7, 14.6, 22.8, 40.2].map((a) => Math.abs(t - (a + 0.4)))) ;
  const o = 1 - smooth(0.25, 0.5, fade);
  const lp = line.attributes.position as THREE.BufferAttribute;
  const cp = curtain.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i <= 240; i++) {
    const x = -30 + (i / 240) * 60;
    const h = terrainH(x, c) + 0.01;
    lp.setXYZ(i, x, h, c);
    cp.setXYZ(i, x, h + 0.7, c);
    cp.setXYZ(i + 241, x, h, c);
  }
  lp.needsUpdate = true;
  cp.needsUpdate = true;
  lmat.opacity = o;
  cmat.opacity = 0.55 * o;
  return (
    <>
      <primitive object={lineObj} />
      <mesh geometry={curtain} material={cmat} />
    </>
  );
};

// ---------------------------------------------------------------- cielo
const Stars = () => {
  const pts = useMemo(() => {
    const r = mulberry32(77);
    const n = 4500;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      pos.set([900 * s * Math.cos(th), 900 * Math.abs(u) * 0.95 + 20, 900 * s * Math.sin(th)], i * 3);
      const b = 0.35 + Math.pow(r(), 3) * 0.9, warm = r();
      col.set([b * (0.9 + 0.1 * warm), b * 0.95, b * (1.05 - 0.15 * warm)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({size: 2.2, sizeAttenuation: false, vertexColors: true, map: dotTexture(), transparent: true, depthWrite: false});
    return new THREE.Points(g, m);
  }, []);
  return <primitive object={pts} />;
};

const EARTH_POS: V3 = [7, 70, -128];
const Earth = ({t}: {t: number}) => {
  const {surf, cloud, atmo} = useMemo(() => {
    const atmoMat = new THREE.ShaderMaterial({
      transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false,
      uniforms: {sun: {value: new THREE.Vector3(-8, 6, 6).normalize()}},
      vertexShader: `varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform vec3 sun; varying vec3 vN; varying vec3 vW; void main(){ vec3 V = normalize(cameraPosition - vW); float rim = pow(1. - abs(dot(V, vN)), 2.2); float lit = smoothstep(-0.35, 0.6, dot(-vN, sun)); gl_FragColor = vec4(vec3(0.35,0.6,1.0)*rim*1.6*lit, rim*lit); }`,
    });
    return {
      surf: new THREE.MeshStandardMaterial({map: earthTexture(), roughness: 0.75, metalness: 0}),
      cloud: new THREE.MeshStandardMaterial({map: cloudTexture(), transparent: true, depthWrite: false, roughness: 1}),
      atmo: atmoMat,
    };
  }, []);
  return (
    <group position={EARTH_POS} rotation={[0.35, t * 0.03 + 2.2, 0.2]}>
      <mesh material={surf}><sphereGeometry args={[13, 96, 64]} /></mesh>
      <mesh material={cloud} rotation={[0, t * 0.012, 0]}><sphereGeometry args={[13.12, 96, 64]} /></mesh>
      <mesh material={atmo}><sphereGeometry args={[14.3, 64, 48]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- sandía
const Melon = ({pos, s, rot}: {pos: V3; s: number; rot: V3}) => {
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({map: melonTexture(), roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.5}), []);
  if (s <= 0.0005) return null;
  return (
    <group position={pos} rotation={rot} scale={[s * 1.18, s, s]}>
      <mesh material={mat} castShadow rotation={[0, 0, Math.PI / 2]}>
        <sphereGeometry args={[1, 96, 64]} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------- guante de astronauta
const Limb = ({a, b, r, mat}: {a: V3; b: V3; r: number; mat: THREE.Material}) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  return (
    <mesh position={mid} quaternion={q} material={mat} castShadow>
      <capsuleGeometry args={[r, Math.max(0.001, len - 2 * r), 6, 16]} />
    </mesh>
  );
};

type Tool = 'seed' | 'pouch' | 'brush' | 'none';
const Glove = ({pos, tool, pinch = 0, tilt = 0}: {pos: V3; tool: Tool; pinch?: number; tilt?: number}) => {
  const m = useMemo(
    () => ({
      white: new THREE.MeshStandardMaterial({color: '#e9e7e2', roughness: 0.85}),
      grey: new THREE.MeshStandardMaterial({color: '#8f9296', roughness: 0.7}),
      orange: new THREE.MeshStandardMaterial({color: '#ff7a1a', roughness: 0.5, emissive: '#3a1400'}),
      metal: new THREE.MeshStandardMaterial({color: '#c9ced6', metalness: 0.9, roughness: 0.25}),
      seed: new THREE.MeshStandardMaterial({color: '#1d1611', roughness: 0.35}),
      pouch: new THREE.MeshPhysicalMaterial({color: '#bfe8ff', roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.85}),
      brush: new THREE.MeshStandardMaterial({color: '#f6d25a', roughness: 0.9, emissive: '#3a2a00'}),
    }),
    []
  );
  const open = 0.012 * (1 - pinch);
  return (
    <group position={pos} rotation={[0, 0, tilt]}>
      {/* manga y puño */}
      <Limb a={[0.16, 0.3, 0.02]} b={[0.5, 0.95, 0.06]} r={0.075} mat={m.white} />
      <Limb a={[0.1, 0.19, 0.01]} b={[0.17, 0.31, 0.02]} r={0.066} mat={m.grey} />
      <mesh position={[0.165, 0.305, 0.02]} rotation={[0, 0, -0.5]} material={m.orange}>
        <torusGeometry args={[0.072, 0.012, 10, 32]} />
      </mesh>
      {/* palma */}
      <Limb a={[0.045, 0.085, 0]} b={[0.1, 0.18, 0.01]} r={0.042} mat={m.white} />
      {/* dedos */}
      <Limb a={[0.035, 0.075, 0.018]} b={[0.0 - open, 0.012, 0.01]} r={0.0135} mat={m.white} />
      <Limb a={[0.06, 0.1, -0.03]} b={[0.012 + open, 0.0, -0.012]} r={0.016} mat={m.white} />
      <Limb a={[0.03, 0.08, -0.005]} b={[0.005, 0.045, 0.03]} r={0.013} mat={m.white} />
      <Limb a={[0.035, 0.088, -0.018]} b={[0.012, 0.05, 0.045]} r={0.012} mat={m.white} />
      <mesh position={[-open, 0.01, 0.01]} material={m.grey}><sphereGeometry args={[0.0137, 12, 12]} /></mesh>
      <mesh position={[0.012 + open, 0.0, -0.012]} material={m.grey}><sphereGeometry args={[0.0162, 12, 12]} /></mesh>
      {tool === 'seed' && (
        <mesh position={[0.004, -0.004, 0]} scale={[0.014, 0.022, 0.008]} rotation={[0, 0, 0.3]} material={m.seed}>
          <sphereGeometry args={[1, 16, 16]} />
        </mesh>
      )}
      {tool === 'pouch' && (
        <group>
          <mesh position={[0.005, 0.0, 0]} rotation={[0, 0, -0.5]} material={m.pouch} scale={[0.035, 0.06, 0.02]}>
            <sphereGeometry args={[1, 20, 16]} />
          </mesh>
          <Limb a={[-0.02, -0.035, 0]} b={[-0.035, -0.07, 0]} r={0.006} mat={m.metal} />
        </group>
      )}
      {tool === 'brush' && (
        <group>
          <Limb a={[0.03, 0.02, 0]} b={[-0.09, -0.1, 0]} r={0.004} mat={m.metal} />
          <mesh position={[-0.1, -0.112, 0]} material={m.brush} scale={[0.012, 0.018, 0.012]} rotation={[0, 0, 0.8]}>
            <sphereGeometry args={[1, 14, 14]} />
          </mesh>
        </group>
      )}
    </group>
  );
};

// ---------------------------------------------------------------- planta
const SEED: V3 = [0, -0.21, 0.035];
const FRUIT: V3 = [0.5, 0, -0.62];

type RootSeg = {geo: THREE.TubeGeometry; t0: number; t1: number; segs: number};
const buildRoots = () => {
  const r = mulberry32(42);
  const out: RootSeg[] = [];
  const grow = (start: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, t0: number, dur: number, depth: number) => {
    const pts = [start.clone()];
    const steps = 10;
    const d = dir.clone();
    let p = start.clone();
    for (let i = 0; i < steps; i++) {
      d.x += (r() - 0.5) * 0.5;
      d.y += (r() - 0.5) * 0.3 - 0.12;
      d.z = 0;
      d.normalize();
      p = p.clone().add(d.clone().multiplyScalar(len / steps));
      p.y = Math.min(p.y, -0.05);
      p.x = clamp(p.x, -1.2, 1.2);
      p.z = 0.03 + 0.008 * (r() - 0.5);
      pts.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    out.push({geo: new THREE.TubeGeometry(curve, 48, rad, 6, false), t0, t1: t0 + dur, segs: 48});
    if (depth < 2) {
      const kids = depth === 0 ? 9 : 3;
      for (let k = 0; k < kids; k++) {
        const f = 0.15 + (k / kids) * 0.75 + (r() - 0.5) * 0.06;
        const at = curve.getPoint(f);
        const side = (k % 2 ? 1 : -1) * (0.6 + r() * 0.5);
        const nd = new THREE.Vector3(side, -0.35 - r() * 0.5, 0);
        grow(at, nd, len * (0.45 + r() * 0.25) * (depth === 0 ? 1 : 0.6), rad * 0.6, t0 + f * dur, dur * 0.75, depth + 1);
      }
    }
  };
  grow(new THREE.Vector3(...SEED), new THREE.Vector3(0, -1, 0), 0.62, 0.0065, 23.9, 6.5, 0);
  return out;
};

const leafGeometry = (() => {
  let g: THREE.ShapeGeometry | null = null;
  return () => {
    if (g) return g;
    const s = new THREE.Shape();
    const N = 90;
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI * 2;
      const lobes = 0.55 + 0.45 * Math.pow(Math.abs(Math.cos(th * 2.5)), 0.6);
      const notch = 1 - 0.5 * Math.exp(-Math.pow((th - Math.PI) / 0.25, 2));
      const r = 0.5 * lobes * notch;
      const x = Math.sin(th) * r * 0.9, y = 0.5 + Math.cos(th) * r;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    g = new THREE.ShapeGeometry(s, 4);
    return g;
  };
})();

const vineCurves = () => [
  new THREE.CatmullRomCurve3([[0, 0.045, -0.1], [-0.22, 0.04, -0.22], [-0.48, 0.035, -0.3], [-0.72, 0.03, -0.5], [-0.95, 0.03, -0.72]].map((p) => new THREE.Vector3(...p))),
  new THREE.CatmullRomCurve3([[0, 0.045, -0.1], [0.2, 0.04, -0.18], [0.36, 0.035, -0.36], [0.62, 0.03, -0.5], [0.88, 0.03, -0.78]].map((p) => new THREE.Vector3(...p))),
  new THREE.CatmullRomCurve3([[0, 0.045, -0.1], [-0.05, 0.04, -0.4], [0.1, 0.035, -0.65], [0.0, 0.03, -0.95]].map((p) => new THREE.Vector3(...p))),
];

const Flower = ({pos, open, fade, mat}: {pos: V3; open: number; fade: number; mat: {petal: THREE.Material; core: THREE.Material}}) => {
  if (open <= 0 || fade >= 1) return null;
  const s = 0.035 * backOut(open) * (1 - fade);
  return (
    <group position={pos} scale={[s, s, s]}>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} rotation={[-Math.PI / 2 + 0.5 * open, 0, 0]} position={[0, 0.25, 0]}>
          <group rotation={[0, 0, (i / 5) * Math.PI * 2]}>
            <mesh material={mat.petal} position={[0, 0.55, 0]} scale={[0.42, 0.62, 1]}>
              <circleGeometry args={[1, 18]} />
            </mesh>
          </group>
        </group>
      ))}
      <mesh material={mat.core} position={[0, 0.3, 0]}><sphereGeometry args={[0.3, 12, 12]} /></mesh>
    </group>
  );
};

const Plant = ({t}: {t: number}) => {
  const data = useMemo(() => {
    const roots = buildRoots();
    const rootMat = new THREE.MeshStandardMaterial({color: '#f1e9cf', roughness: 0.6, emissive: '#4a4030'});
    const stemCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(...SEED), new THREE.Vector3(0.0, -0.12, 0.03), new THREE.Vector3(0, -0.02, 0.01), new THREE.Vector3(0, 0.05, -0.05), new THREE.Vector3(0, 0.045, -0.1)]);
    const stemGeo = new THREE.TubeGeometry(stemCurve, 40, 0.012, 8, false);
    const vines = vineCurves().map((c) => ({c, geo: new THREE.TubeGeometry(c, 80, 0.009, 7, false)}));
    const green = new THREE.MeshStandardMaterial({color: '#4f9a3c', roughness: 0.55});
    const leafMat = new THREE.MeshStandardMaterial({color: '#3b8a34', roughness: 0.55, side: THREE.DoubleSide, emissive: '#0b1f08'});
    const r = mulberry32(8);
    const leaves = vines.flatMap((v, vi) =>
      Array.from({length: vi === 2 ? 4 : 6}, (_, k) => {
        const f = 0.12 + (k / (vi === 2 ? 4 : 6)) * 0.85;
        const p = v.c.getPoint(f);
        const tan = v.c.getTangent(f);
        const yaw = Math.atan2(tan.x, tan.z) + (k % 2 ? 1.2 : -1.2);
        return {vi, f, p: [p.x, p.y, p.z] as V3, yaw, size: 0.11 + r() * 0.07, tilt: 0.25 + r() * 0.35};
      })
    );
    const flowerMat = {
      petal: new THREE.MeshStandardMaterial({color: '#ffd43a', roughness: 0.6, side: THREE.DoubleSide, emissive: '#4a3000'}),
      core: new THREE.MeshStandardMaterial({color: '#ff9c1a', roughness: 0.6}),
    };
    const male = vines[0].c.getPoint(0.62);
    const pollenMat = new THREE.SpriteMaterial({map: dotTexture(), color: '#ffd84d', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false});
    return {roots, rootMat, stemGeo, vines, green, leafMat, leaves, flowerMat, male: [male.x, male.y, male.z] as V3, pollenMat};
  }, []);

  if (t < 23.6) return null;
  const seg = (geo: THREE.TubeGeometry, segs: number, frac: number) => {
    geo.setDrawRange(0, Math.floor(clamp(frac) * segs) * (geo.parameters.radialSegments * 6));
    return frac > 0;
  };
  const stemF = range(24.2, 25.4, t);
  const vineF = [range(25.2, 30.8, t), range(25.4, 31.2, t), range(26.2, 31.5, t)];
  const maleOpen = range(28.2, 28.9, t);
  const femOpen = range(28.6, 29.3, t);
  const femPos: V3 = [FRUIT[0] - 0.05, 0.05, FRUIT[2] + 0.08];
  const fadeFlowers = range(36.5, 38.5, t);

  return (
    <group>
      {data.roots.map((rs, i) => (seg(rs.geo, rs.segs, easeOut(range(rs.t0, rs.t1, t))) ? <mesh key={i} geometry={rs.geo} material={data.rootMat} /> : null))}
      {seg(data.stemGeo, 40, stemF) && <mesh geometry={data.stemGeo} material={data.green} castShadow />}
      {data.vines.map((v, i) => (seg(v.geo, 80, vineF[i]) ? <mesh key={i} geometry={v.geo} material={data.green} castShadow /> : null))}
      {data.leaves.map((l, i) => {
        const g = (vineF[l.vi] - l.f) * 5;
        if (g <= 0) return null;
        const s = l.size * backOut(clamp(g), 1.4);
        const flutter = 0.05 * Math.sin(t * 2.3 + i);
        return (
          <group key={i} position={l.p} rotation={[0, l.yaw, 0]}>
            <Limb a={[0, 0, 0]} b={[0, 0.05 * clamp(g), 0.03 * clamp(g)]} r={0.004} mat={data.green} />
            <mesh geometry={leafGeometry()} material={data.leafMat} position={[0, 0.05 * clamp(g), 0.03 * clamp(g)]} rotation={[-Math.PI / 2 + l.tilt + flutter, 0, 0]} scale={[s, s, s]} castShadow />
          </group>
        );
      })}
      <Flower pos={[data.male[0], data.male[1] + 0.03, data.male[2]]} open={maleOpen} fade={fadeFlowers} mat={data.flowerMat} />
      <Flower pos={[femPos[0], femPos[1] + 0.02, femPos[2]]} open={femOpen} fade={range(33.2, 35, t)} mat={data.flowerMat} />
      <Pollen t={t} from={[data.male[0], data.male[1] + 0.05, data.male[2]]} to={[femPos[0], femPos[1] + 0.04, femPos[2]]} mat={data.pollenMat} />
    </group>
  );
};

export const POLLEN_PATH = (t: number, from: V3, to: V3): V3 => {
  // trayectoria de la brocha: flor macho -> flor hembra
  if (t < 30.4) {
    const k = easeInOut(range(29.5, 30.1, t));
    return [lerp(from[0] + 0.25, from[0], k), lerp(from[1] + 0.25, from[1], k) + 0.01 * Math.sin(t * 30) * range(30.1, 30.4, t), from[2]];
  }
  const k = easeInOut(range(30.5, 31.3, t));
  const arc = Math.sin(k * Math.PI) * 0.18;
  const p: V3 = [lerp(from[0], to[0], k), lerp(from[1], to[1], k) + arc, lerp(from[2], to[2], k)];
  if (t > 31.3) {
    const out = easeInOut(range(31.7, 32.4, t));
    return [p[0] + 0.3 * out, p[1] + 0.35 * out + 0.008 * Math.sin(t * 30) * range(31.3, 31.7, t) * (1 - out), p[2]];
  }
  return p;
};

const Pollen = ({t, from, to, mat}: {t: number; from: V3; to: V3; mat: THREE.SpriteMaterial}) => {
  if (t < 30.0 || t > 32.4) return null;
  const r = mulberry32(13);
  const parts = [];
  for (let i = 0; i < 26; i++) {
    const birth = 30.1 + r() * 1.5, life = 0.5 + r() * 0.6;
    const age = t - birth;
    if (age < 0 || age > life) {
      r(); r(); r();
      continue;
    }
    const at = POLLEN_PATH(birth, from, to);
    const vx = (r() - 0.5) * 0.12, vy = r() * 0.08, vz = (r() - 0.5) * 0.12;
    // sin aire: trayectoria balística pura con gravedad lunar
    const p: V3 = [at[0] + vx * age, at[1] + vy * age - 0.5 * G_LUNA * 0.05 * age * age, at[2] + vz * age];
    const s = 0.012 * (1 - age / life);
    parts.push(<sprite key={i} material={mat} position={p} scale={[s, s, s]} />);
  }
  return <>{parts}</>;
};

// ---------------------------------------------------------------- invernadero
type Panel = {geo: THREE.BufferGeometry; edges: THREE.EdgesGeometry; c: THREE.Vector3; order: number};
const buildDome = (R: number): Panel[] => {
  const ico = new THREE.IcosahedronGeometry(R, 2).toNonIndexed();
  const p = ico.attributes.position as THREE.BufferAttribute;
  const out: Panel[] = [];
  for (let i = 0; i < p.count; i += 3) {
    const a = new THREE.Vector3().fromBufferAttribute(p, i), b = new THREE.Vector3().fromBufferAttribute(p, i + 1), c = new THREE.Vector3().fromBufferAttribute(p, i + 2);
    const cen = a.clone().add(b).add(c).divideScalar(3);
    if (cen.y < 0.02) continue;
    for (const v of [a, b, c]) if (v.y < 0) v.y = 0;
    const g = new THREE.BufferGeometry().setFromPoints([a.sub(cen), b.sub(cen), c.sub(cen)]);
    g.computeVertexNormals();
    out.push({geo: g, edges: new THREE.EdgesGeometry(g), c: cen, order: 0});
  }
  const r = mulberry32(4);
  out.forEach((pn) => (pn.order = pn.c.y / R + r() * 0.12 + (Math.atan2(pn.c.z, pn.c.x) / Math.PI + 1) * 0.06));
  const sorted = [...out].sort((x, y) => x.order - y.order);
  sorted.forEach((pn, i) => (pn.order = i / sorted.length));
  return out;
};

const DOME_R = 1.3;
const Greenhouse = ({t}: {t: number}) => {
  const d = useMemo(() => {
    const panels = buildDome(DOME_R);
    const glass = new THREE.MeshPhysicalMaterial({color: '#cfefff', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: CLIP, clearcoat: 1});
    const frame = new THREE.LineBasicMaterial({color: '#e6eef5', transparent: true, opacity: 0.9, clippingPlanes: CLIP});
    const flash = new THREE.LineBasicMaterial({color: '#7ff6ff', transparent: true, clippingPlanes: CLIP});
    const metal = new THREE.MeshStandardMaterial({color: '#b9c0c9', metalness: 0.85, roughness: 0.3, clippingPlanes: CLIP});
    const led = new THREE.MeshStandardMaterial({color: '#222', emissive: '#ff3fd2', emissiveIntensity: 0, clippingPlanes: CLIP});
    const water = new THREE.MeshStandardMaterial({color: '#3fb7ff', transparent: true, opacity: 0.75, roughness: 0.1, emissive: '#06304a', clippingPlanes: CLIP});
    const tank = new THREE.MeshPhysicalMaterial({color: '#e8f6ff', transparent: true, opacity: 0.22, roughness: 0.05, clippingPlanes: CLIP, depthWrite: false});
    const soil = new THREE.MeshStandardMaterial({map: soilTexture(), roughness: 1, clippingPlanes: CLIP});
    const soilFace = new THREE.MeshStandardMaterial({map: soilTexture(), roughness: 1});
    const haze = new THREE.MeshBasicMaterial({color: '#7fd8ff', transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending, clippingPlanes: CLIP});
    return {panels, glass, frame, flash, metal, led, water, tank, soil, soilFace, haze};
  }, []);
  if (t < 15.3) return null;
  const leave = easeInOut(range(40.4, 41.6, t));
  const baseS = easeOut(range(15.4, 15.95, t));
  const pressure = range(19.4, 20.6, t);
  const waterF = easeInOut(range(20.0, 20.9, t));
  const soilF = backOut(range(20.6, 21.4, t), 1.2);
  const lightsOn = (i: number) => smooth(21.2 + i * 0.07, 21.3 + i * 0.07, t);
  const daycycle = t > 23.6 && t < 37 ? 0.8 + 0.2 * Math.sin(t * 3.2) : 1;
  d.haze.opacity = 0.07 * Math.sin(Math.PI * pressure) + 0.015 * pressure;
  d.flash.opacity = Math.max(0, 1 - Math.abs(t - 19.5) * 2.2);
  return (
    <group>
      <mesh material={d.metal} position={[0, 0.03 * baseS, 0]} scale={[1, baseS, 1]} receiveShadow castShadow>
        <cylinderGeometry args={[DOME_R + 0.04, DOME_R + 0.06, 0.06, 64, 1, true]} />
      </mesh>
      {d.panels.map((pn, i) => {
        const st = 15.9 + pn.order * 3.0;
        const k = spring(t - st, 13, 7);
        if (t < st || leave >= 1) return null;
        const away = 1 - clamp(k, 0, 1.2);
        const out = pn.c.clone().normalize();
        const lv = leave * (1.5 + pn.order * 3);
        const pos = pn.c.clone().add(out.multiplyScalar(away * 1.2 + lv)).add(new THREE.Vector3(0, away * 0.8 + lv * 0.6, 0));
        const snap = Math.max(0, 1 - (t - st - 0.25) * 4);
        const sc = 1 - 0.4 * clamp(away) - 0.5 * leave;
        return (
          <group key={i} position={pos} rotation={[away * 1.4 + leave * 2, away * 0.8, 0]} scale={sc}>
            <mesh geometry={pn.geo} material={d.glass} />
            <lineSegments geometry={pn.edges} material={snap > 0 && snap < 1 ? d.flash : d.frame} />
          </group>
        );
      })}
      {/* presurización */}
      {pressure > 0 && leave < 1 && <mesh material={d.haze}><sphereGeometry args={[DOME_R * 0.98, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>}
      {/* tanque de agua */}
      {t > 19.9 && leave < 1 && (
        <group position={[-0.78, 0, -0.62]} scale={1 - leave}>
          <mesh material={d.tank} position={[0, 0.25, 0]}><cylinderGeometry args={[0.13, 0.13, 0.5, 32]} /></mesh>
          <mesh material={d.water} position={[0, 0.02 + 0.23 * waterF, 0]} scale={[1, Math.max(0.001, waterF), 1]}><cylinderGeometry args={[0.12, 0.12, 0.46, 32]} /></mesh>
          <mesh material={d.metal} position={[0, 0.51, 0]}><cylinderGeometry args={[0.14, 0.14, 0.03, 32]} /></mesh>
        </group>
      )}
      {/* sustrato con nutrientes */}
      {soilF > 0 && (
        <mesh material={d.soil} position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[soilF, soilF, 1]} receiveShadow>
          <circleGeometry args={[DOME_R - 0.03, 64]} />
        </mesh>
      )}
      {t > 23 && t < 41 && soilF > 0 && (
        <mesh material={d.soilFace} position={[0, -0.24, 0.005]}>
          <planeGeometry args={[2 * (DOME_R - 0.03), 0.48]} />
        </mesh>
      )}
      {/* luces de cultivo */}
      {t > 21 && leave < 1 && (
        <group position={[0, 1.02, 0]}>
          {Array.from({length: 8}, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55]} rotation={[0, -a, 0]} material={d.led}>
                <boxGeometry args={[0.04, 0.02, 0.3]} />
              </mesh>
            );
          })}
          <pointLight position={[0, -0.05, -0.2]} color="#ff7ae6" intensity={3.2 * lightsOn(7) * daycycle * (1 - leave)} distance={4} decay={1.4} />
          <pointLight position={[0, -0.05, -0.2]} color="#fff2d6" intensity={1.4 * lightsOn(7) * (1 - leave)} distance={4} decay={1.4} />
        </group>
      )}
      {(() => {
        d.led.emissiveIntensity = 4 * lightsOn(4) * daycycle * (1 - leave);
        return null;
      })()}
    </group>
  );
};

// ---------------------------------------------------------------- agua: gotas, charco, burbujas, hielo
const WaterFX = ({t}: {t: number}) => {
  const m = useMemo(
    () => ({
      water: new THREE.MeshPhysicalMaterial({color: '#5cc8ff', roughness: 0.05, transparent: true, opacity: 0.85, emissive: '#05314d', clearcoat: 1}),
      ice: new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.15, metalness: 0.1, emissive: '#9fd8ff', emissiveIntensity: 0.35, flatShading: true}),
      wet: new THREE.MeshBasicMaterial({color: '#2b6fa8', transparent: true, opacity: 0.0, depthWrite: false}),
      vapor: new THREE.SpriteMaterial({map: dotTexture(), color: '#dff4ff', transparent: true, depthWrite: false}),
      bubble: new THREE.MeshPhysicalMaterial({color: '#b8ecff', roughness: 0, transparent: true, opacity: 0.6, clearcoat: 1}),
      dust: new THREE.SpriteMaterial({map: dotTexture(), color: '#bdb6aa', transparent: true, depthWrite: false}),
      hole: new THREE.MeshBasicMaterial({color: '#4a443d', transparent: true, opacity: 0.45}),
      ring: new THREE.MeshBasicMaterial({color: '#7ff3ff', transparent: true, depthWrite: false}),
      seed: new THREE.MeshStandardMaterial({color: '#1d1611', roughness: 0.35}),
      sprout: new THREE.MeshStandardMaterial({color: '#f3ecd2', roughness: 0.5}),
    }),
    []
  );
  const els: React.ReactNode[] = [];
  const PUD: V3 = [0.0, terrainH(-0.035, -0.1) + 0.004, -0.1];
  // semilla enterrada (visible en el corte)
  if (t > 4.55) {
    const into = easeInOut(range(4.55, 4.95, t));
    const swell = 1 + 0.25 * range(23.7, 24.4, t);
    const shiver = t > 9 && t < 15 ? 0.0015 * Math.sin(t * 50) : 0;
    els.push(
      <mesh key="seed" material={m.seed} position={[SEED[0] + shiver, lerp(-0.005, SEED[1], into), SEED[2]]} rotation={[0, 0, 0.3]} scale={[0.014 * swell, 0.022 * swell, 0.008]}>
        <sphereGeometry args={[1, 20, 20]} />
      </mesh>,
      <mesh key="hole" material={m.hole} position={[0, lerp(-0.003, SEED[1] / 2, into), 0.012]} scale={[1, Math.max(0.01, into), 1]}>
        <planeGeometry args={[0.012, Math.abs(SEED[1])]} />
      </mesh>
    );
  }
  // marcador de la semilla (estilo simulador)
  const mk = smooth(4.9, 5.3, t) * (1 - smooth(23.4, 23.9, t)) * (t > 15 && t < 23 ? 0 : 1);
  if (mk > 0) {
    const pulse = (t * 1.2) % 1;
    m.ring.opacity = mk * (1 - pulse) * 0.9;
    m.ring.color.set(t > 7.2 && t < 15 ? '#ff4d5e' : '#7ff3ff');
    els.push(
      <mesh key="ring" material={m.ring} position={[SEED[0], SEED[1], 0.045]} scale={0.03 + pulse * 0.04}>
        <ringGeometry args={[0.85, 1, 48]} />
      </mesh>
    );
  }
  // polvo levantado al enterrar: parábolas perfectas (no hay aire)
  if (t > 4.6 && t < 7) {
    const r = mulberry32(31);
    for (let i = 0; i < 30; i++) {
      const a = r() * Math.PI * 2, sp = 0.15 + r() * 0.35, up = 0.4 + r() * 0.6;
      const age = t - 4.62;
      const y = up * sp * age - 0.5 * G_LUNA * age * age;
      if (y < 0) continue;
      const s = 0.006;
      els.push(<sprite key={'d' + i} material={m.dust} position={[Math.cos(a) * sp * age, 0.005 + y, -0.02 + Math.sin(a) * sp * age * 0.6]} scale={[s, s, s]} />);
    }
  }
  if (t > 15.2) return <>{els}</>;
  // gotas cayendo con gravedad lunar (1.62 m/s²)
  const DROP_T0 = 5.45;
  const nozzle: V3 = [-0.035, 0.5, -0.1];
  let landed = 0;
  for (let i = 0; i < 9; i++) {
    const birth = DROP_T0 + i * 0.13;
    const age = t - birth;
    if (age < 0) continue;
    const y = nozzle[1] - 0.5 * G_LUNA * age * age;
    if (y <= PUD[1]) {
      landed++;
      const sAge = -(Math.sqrt((2 * (nozzle[1] - PUD[1])) / G_LUNA) - age);
      if (sAge < 0.35) {
        const rr = 0.01 + sAge * 0.25;
        els.push(
          <mesh key={'sp' + i} position={[nozzle[0], PUD[1] + 0.002, nozzle[2]]} rotation={[-Math.PI / 2, 0, 0]} material={m.water}>
            <ringGeometry args={[rr, rr + 0.004, 32]} />
          </mesh>
        );
      }
      continue;
    }
    const stretch = 1 + Math.min(1.5, G_LUNA * age * 0.9);
    els.push(
      <mesh key={'dr' + i} material={m.water} position={[nozzle[0], y, nozzle[2]]} scale={[0.008, 0.008 * stretch, 0.008]}>
        <sphereGeometry args={[1, 14, 14]} />
      </mesh>
    );
  }
  const boil = range(9.3, 13.0, t);
  const freeze = range(11.4, 14.2, t);
  const pr = landed > 0 ? (0.03 + 0.08 * (landed / 9)) * (1 - 0.45 * boil) : 0;
  if (pr > 0) {
    m.water.color.set('#5cc8ff').lerp(new THREE.Color('#eaf6ff'), freeze);
    m.water.opacity = 0.85 + 0.1 * freeze;
    els.push(
      <mesh key="pud" material={m.water} position={[nozzle[0], PUD[1], nozzle[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.8, 1]}>
        <circleGeometry args={[pr, 48]} />
      </mesh>
    );
  }
  // humedad filtrándose en el suelo (en el corte)
  const wetIn = easeOut(range(5.9, 7.2, t));
  m.wet.opacity = 0.38 * wetIn * (1 - 0.8 * range(9.6, 12.5, t));
  if (wetIn > 0)
    els.push(
      <mesh key="wet" material={m.wet} position={[nozzle[0] * 0.5, -0.115, 0.008]} scale={[1, 0.55 * wetIn + 0.01, 1]}>
        <circleGeometry args={[0.13, 40]} />
      </mesh>
    );
  // ebullición: burbujas que suben y revientan
  if (t > 9.3 && t < 13.6) {
    const r = mulberry32(55);
    for (let i = 0; i < 70; i++) {
      const per = 0.35 + r() * 0.4, ph = r() * per, ang = r() * Math.PI * 2, rad = Math.sqrt(r()) * 0.85;
      const local = (t - 9.3 + ph) % per;
      const k = local / per;
      const alive = boil < 1 ? 1 : 0;
      const density = smooth(0, 0.15, boil) * (1 - smooth(0.55, 1, freeze));
      if (r() > density || !alive) continue;
      const s = 0.004 + 0.008 * k;
      els.push(
        <mesh key={'b' + i} material={m.bubble} position={[nozzle[0] + Math.cos(ang) * rad * pr, PUD[1] + 0.003 + k * 0.03, nozzle[2] + Math.sin(ang) * rad * pr * 0.8]} scale={[s, s * (k > 0.85 ? 0.4 : 1), s]}>
          <sphereGeometry args={[1, 10, 10]} />
        </mesh>
      );
    }
  }
  // vapor que escapa al vacío
  if (t > 9.4 && t < 14.6) {
    const r = mulberry32(66);
    for (let i = 0; i < 40; i++) {
      const per = 1.4 + r() * 0.8, ph = r() * per, dx = (r() - 0.5) * 0.3, dz = (r() - 0.5) * 0.2;
      const local = (t - 9.4 + ph) % per;
      const k = local / per;
      const fade = (1 - smooth(0.6, 1, freeze)) * smooth(9.4, 10.0, t);
      const s = 0.03 + k * 0.12;
      m.vapor.opacity = 0.22;
      els.push(<sprite key={'v' + i} material={m.vapor} position={[nozzle[0] + dx * k, PUD[1] + 0.02 + k * 0.5, nozzle[2] + dz * k]} scale={[s * fade, s * fade, s * fade]} />);
    }
  }
  // cristales de hielo
  if (freeze > 0) {
    const r = mulberry32(88);
    for (let i = 0; i < 46; i++) {
      const ang = r() * Math.PI * 2, rad = Math.sqrt(r()) * 0.95, st = r() * 0.8, sz = 0.003 + r() * 0.006;
      const g = backOut(clamp((freeze - st * 0.7) * 3));
      if (g <= 0) continue;
      els.push(
        <mesh key={'ice' + i} material={m.ice} position={[nozzle[0] + Math.cos(ang) * rad * pr, PUD[1] + 0.002, nozzle[2] + Math.sin(ang) * rad * pr * 0.8]} rotation={[r() * 3, r() * 3, r() * 3]} scale={[sz * g, sz * g * 0.7, sz * g * 1.6]}>
          <octahedronGeometry args={[1, 0]} />
        </mesh>
      );
    }
  }
  return <>{els}</>;
};

// ---------------------------------------------------------------- cámara
const KEYS: CamKey[] = [
  {t: 0, pos: [0, 1.05, 7.6], look: [0, 2.55, 0], fov: 44},
  {t: 2.55, pos: [0.45, 1.5, 5.7], look: [0, 2.3, 0], fov: 40},
  {t: 3.35, pos: [0, 0.26, 1.85], look: [0, -0.06, 0], fov: 40},
  {t: 6.8, pos: [0.05, 0.2, 1.55], look: [0, -0.07, 0], fov: 40},
  {t: 9.1, pos: [0.22, 0.28, 1.2], look: [-0.02, -0.06, -0.06], fov: 40},
  {t: 14.5, pos: [0.32, 0.3, 1.05], look: [-0.02, -0.04, -0.07], fov: 40},
  {t: 15.7, pos: [4.0, 2.5, 6.1], look: [0, 0.6, 0], fov: 40},
  {t: 22.6, pos: [2.9, 1.8, 4.9], look: [0, 0.55, 0], fov: 40},
  {t: 23.6, pos: [0, 0.5, 3.0], look: [0, -0.02, -0.2], fov: 42},
  {t: 28.6, pos: [0.25, 0.62, 2.75], look: [0.05, 0.05, -0.3], fov: 42},
  {t: 29.8, pos: [0.25, 0.42, 1.5], look: [0.0, 0.05, -0.45], fov: 40},
  {t: 32.6, pos: [0.7, 0.42, 1.25], look: [0.35, 0.06, -0.5], fov: 40},
  {t: 33.6, pos: [1.55, 0.75, 1.55], look: [0.45, 0.18, -0.6], fov: 40},
  {t: 39.9, pos: [2.0, 1.0, 2.2], look: [0.45, 0.22, -0.6], fov: 40},
  {t: 41.6, pos: [0.3, 1.25, 6.9], look: [0, 2.5, 0], fov: 43},
  {t: 45, pos: [0.05, 1.1, 7.5], look: [0, 2.55, 0], fov: 44},
];

const CameraRig = ({t}: {t: number}) => {
  const {camera} = useThree();
  const k = sampleKeys(KEYS, t);
  // ligero movimiento de cámara en mano
  const hx = 0.006 * Math.sin(t * 0.9) + 0.003 * Math.sin(t * 2.1);
  const hy = 0.005 * Math.sin(t * 1.3 + 1);
  const dist = Math.hypot(k.pos[0] - k.look[0], k.pos[1] - k.look[1], k.pos[2] - k.look[2]);
  camera.position.set(k.pos[0] + hx * dist, k.pos[1] + hy * dist, k.pos[2]);
  camera.lookAt(k.look[0], k.look[1], k.look[2]);
  (camera as THREE.PerspectiveCamera).fov = k.fov ?? 40;
  (camera as THREE.PerspectiveCamera).near = 0.02;
  (camera as THREE.PerspectiveCamera).far = 3000;
  camera.updateProjectionMatrix();
  return null;
};

// ---------------------------------------------------------------- escena completa
export const Scene = ({t}: {t: number}) => {
  const c = cutAt(t);
  clipPlane.constant = c === null ? 1e4 : c;

  // sandía: flotando (0-3 s) -> se contrae en semilla; crece en el invernadero; despega al final.
  let melon: {pos: V3; s: number; rot: V3} = {pos: [0, 2.2, 0], s: 0, rot: [0, 0, 0]};
  if (t < 3.1) {
    const bob = 0.08 * Math.sin(t * 1.6);
    const shrink = easeInOut(range(2.45, 3.05, t));
    melon = {pos: [0, 2.2 + bob - shrink * 1.6, 0], s: lerp(1, 0.0, shrink), rot: [0.15, t * 0.35 + shrink * 6, 0.1]};
  } else if (t > 32.4) {
    const grow = backOut(range(32.6, 36.8, t), 1.25);
    const sz = lerp(0.03, 0.3, clamp(grow, 0, 1.2));
    const rest: V3 = [FRUIT[0], sz * 0.98 + 0.008, FRUIT[2]];
    const lift = easeInOut(range(40.3, 41.8, t));
    const hop = Math.sin(Math.PI * lift) * 0.8;
    const bob = 0.08 * Math.sin(t * 1.6) * lift;
    melon = {
      pos: [lerp(rest[0], 0, lift), lerp(rest[1], 2.2, lift) + hop + bob, lerp(rest[2], 0, lift)],
      s: lerp(sz, 1, lift),
      rot: [0.15 * lift, -0.6 + lift * 1.2 + (t - 41.8 > 0 ? (t - 41.8) * 0.35 : 0), 0.1 * lift],
    };
  }

  // guante: siembra (3-5.2), riego (5.0-7.2), polinización (29.4-32.5)
  let glove: React.ReactNode = null;
  if (t > 3.0 && t < 4.95) {
    const inK = easeOut(range(3.0, 3.8, t));
    const press = easeInOut(range(4.0, 4.5, t));
    const outK = easeInOut(range(4.55, 4.95, t));
    glove = <Glove tool={t < 4.55 ? 'seed' : 'none'} pinch={t < 4.5 ? 1 : 0} pos={[0.6 * (1 - inK) + 0.4 * outK, 0.75 * (1 - inK) + 0.18 - 0.17 * press + 0.6 * outK, -0.02]} />;
  } else if (t > 4.95 && t < 7.3) {
    const inK = easeOut(range(4.95, 5.4, t));
    const outK = easeInOut(range(6.7, 7.3, t));
    glove = <Glove tool="pouch" pinch={1} tilt={0.0} pos={[0.6 * (1 - inK) + 0.5 * outK, 0.57 + 0.5 * (1 - inK) + 0.5 * outK, -0.1]} />;
  } else if (t > 29.3 && t < 32.5) {
    const from: V3 = [-0.48, 0.035, -0.3];
    const p = POLLEN_PATH(t, [from[0], from[1] + 0.05, from[2]], [FRUIT[0] - 0.05, 0.09, FRUIT[2] + 0.08]);
    glove = <Glove tool="brush" pinch={1} pos={[p[0] + 0.1, p[1] + 0.112, p[2]]} />;
  }

  return (
    <>
      <CameraRig t={t} />
      <color attach="background" args={['#000']} />
      <ambientLight intensity={0.05} />
      <hemisphereLight args={['#5d7fb8', '#1a1a1a', 0.35]} />
      <directionalLight
        position={[-8, 6, 6]}
        intensity={3.4}
        color="#fff3e2"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-near={0.5}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
        shadow-normalBias={0.01}
      />
      <directionalLight position={[6, 3, -9]} intensity={0.9} color="#8fb4ff" />
      <Stars />
      <Earth t={t} />
      <Terrain />
      <CutFace c={c} />
      <ScanLine c={c} t={t} />
      <WaterFX t={t} />
      <Greenhouse t={t} />
      <Plant t={t} />
      <Melon {...melon} />
      {glove}
    </>
  );
};
