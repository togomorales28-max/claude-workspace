import {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import ESTADOS from '../estados.json';
import PUNTOS from '../puntos.json';
import {azar, cl, mix} from '../lib';
import {campo, mallar, ruido3, type Prim} from './sdf';
import {Destello, lienzo, tex, type V} from './cine';
import {Casco} from './Casco';

const memo = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
const caja = (w: number, h: number, d: number, r: number, s = 4) => new RoundedBoxGeometry(w, h, d, s, r);

/* ═════ balón de cuero ═════ */
const perfil = (y: number) => 0.6 * Math.max(0, 1 - y * y) ** 0.72 + 0.0001;
const geoBalon = memo(() => new THREE.LatheGeometry(Array.from({length: 65}, (_, i) => { const y = -1 + i / 32; return new THREE.Vector2(perfil(y), y); }), 72));
const cuero = memo(() => {
  const N = 1024, col = lienzo(N, N, (g) => { const im = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { const x = (i % N) / N, y = Math.floor(i / N) / N, n = ruido3(x * 7, y * 7, 2) * 0.5 + ruido3(x * 23, y * 23, 5) * 0.35, m = ruido3(x * 5 + 9, y * 9, 7), s = Math.max(0, m - 0.25) * 1.2, k = 1 + n * 0.3; im.data[i * 4] = (112 + 70 * s) * k; im.data[i * 4 + 1] = (50 + 62 * s) * k; im.data[i * 4 + 2] = (26 + 44 * s) * k; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0);
    g.strokeStyle = 'rgba(20,8,4,.85)'; g.lineWidth = 5; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo((k * N) / 4, 0); g.lineTo((k * N) / 4, N); g.stroke(); }
    for (const y of [0.2, 0.8]) { g.fillStyle = 'rgba(232,228,216,.93)'; g.fillRect(0, y * N - 26, N, 52); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(96,58,36,${0.5 * azar(i)})`; g.fillRect(azar(i + 0.2) * N, y * N - 26 + azar(i + 0.5) * 52, 3 + 9 * azar(i + 0.8), 2); } } });
  const bump = lienzo(N, N, (g) => { g.fillStyle = '#777'; g.fillRect(0, 0, N, N); for (let i = 0; i < 26000; i++) { const v = 130 + 90 * azar(i + 0.4); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(azar(i) * N, azar(i + 0.6) * N, 2.6, 0, 7); g.fill(); } g.fillStyle = '#222'; for (let k = 0; k <= 4; k++) g.fillRect((k * N) / 4 - 3, 0, 6, N); }); bump.colorSpace = THREE.NoColorSpace;
  return {piel: new THREE.MeshPhysicalMaterial({map: col, bumpMap: bump, bumpScale: 1.6, roughness: 0.62, sheen: 0.3, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffb27a')}), cinta: new THREE.MeshStandardMaterial({color: '#e9e4d6', roughness: 0.75})};
});
const geoCinta = memo(() => { const l: THREE.BufferGeometry[] = []; const z = (y: number) => perfil(y) + 0.012; for (const x of [-0.035, 0.035]) l.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length: 9}, (_, i) => { const y = -0.36 + i * 0.09; return new THREE.Vector3(x, y, z(y)); })), 20, 0.011, 6)); for (let i = 0; i < 8; i++) { const y = -0.32 + i * 0.0915; const g = new THREE.CapsuleGeometry(0.021, 0.17, 4, 8); g.rotateZ(Math.PI / 2); g.translate(0, y, z(y) + 0.012); l.push(g); } return mergeGeometries(l.map((g) => g.toNonIndexed()))!; });
export const Balon: React.FC<{p?: V; rot?: V; s?: number}> = ({p = [0, 0, 0], rot = [0, 0, 0], s = 1}) => { const m = cuero(); return <group position={p} rotation={rot} scale={s}><mesh geometry={geoBalon()} material={m.piel} rotation={[0, Math.PI / 4, 0]} castShadow /><mesh geometry={geoCinta()} material={m.cinta} /></group>; };

/* ═════ computadora ═════ */
const PLAST = new THREE.MeshPhysicalMaterial({color: '#b9b2a0', roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.6}), PLAST2 = new THREE.MeshStandardMaterial({color: '#8d8778', roughness: 0.7}), OSC = new THREE.MeshStandardMaterial({color: '#0a0b0d', roughness: 0.4});
const geoMon = memo(() => {
  const f = new THREE.Shape(), rr = (s: THREE.Shape | THREE.Path, x: number, y: number, w: number, h: number, r: number) => { s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); };
  rr(f, -0.68, -0.6, 1.36, 1.14, 0.06); const h = new THREE.Path(); rr(h, -0.545, -0.405, 1.09, 0.825, 0.05); f.holes.push(h);
  const marco = new THREE.ExtrudeGeometry(f, {depth: 0.16, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.03, bevelSegments: 5, curveSegments: 10}); marco.translate(0, 0, -0.16);
  const atras = new THREE.CylinderGeometry(0.52, 0.93, 0.75, 4, 1).toNonIndexed(); atras.rotateY(Math.PI / 4); atras.rotateX(-Math.PI / 2); atras.scale(1, 0.84, 1); atras.translate(0, -0.03, -0.55); atras.computeVertexNormals();
  const vid = new THREE.PlaneGeometry(1.12, 0.85, 24, 24), q = vid.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, 0.045 * (1 - (q.getX(i) / 0.56) ** 2 * 0.6 - (q.getY(i) / 0.42) ** 2 * 0.4) - 0.055); vid.computeVertexNormals();
  return {marco, atras, vid, base: caja(0.8, 0.09, 0.62, 0.035), cuello: caja(0.4, 0.14, 0.4, 0.05), torre: caja(0.46, 1.15, 1.1, 0.03), tapa: caja(0.4, 0.13, 0.03, 0.01), boton: new THREE.CylinderGeometry(0.03, 0.03, 0.03, 24)};
});
const FOSFORO = memo(() => new THREE.ShaderMaterial({toneMapped: false, uniforms: {m: {value: null}, e: {value: 1}, k: {value: 1}, t: {value: 0}},
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 v; uniform sampler2D m; uniform float e, k, t; void main(){ vec2 q = v; float ap = clamp(e, 0., 1.); float alto = mix(.004, 1., smoothstep(.35, 1., ap)), ancho = smoothstep(0., .4, ap); vec2 z = (q - .5) / vec2(max(ancho, .001), alto) + .5;
    if (z.x < 0. || z.x > 1. || z.y < 0. || z.y > 1. || ap <= 0.) { gl_FragColor = vec4(vec3(.004, .005, .008), 1.); return; } vec3 c = texture2D(m, z).rgb; float fr = fwidth(z.y * 384.); float sc = .9 + .1 * sin(z.y * 384. * 6.2832) * (1. - smoothstep(.18, .45, fr)); float vi = 1. - .45 * smoothstep(.3, .75, length(q - .5)); c = c * sc * vi * (1. + .015 * sin(t * 70.)); c = mix(vec3(3.2, 3.6, 5.), c, smoothstep(.5, 1., ap)); gl_FragColor = vec4(c * k, 1.); }`}));
export const Computadora: React.FC<{t: number; img: THREE.Texture | null; e?: number; k?: number; torre?: boolean}> = ({t, img, e = 1, k = 1.25, torre = true}) => {
  const g = geoMon(), m = FOSFORO(); m.uniforms.m.value = img; m.uniforms.e.value = e; m.uniforms.k.value = k; m.uniforms.t.value = t;
  return (<group>
    <group position={[0, 0.83, -0.35]} rotation={[-0.04, 0, 0]}><mesh geometry={g.marco} material={PLAST} castShadow receiveShadow /><mesh geometry={g.atras} material={PLAST2} castShadow /><mesh geometry={g.vid} material={m} />
      <mesh position={[0, 0, -0.1]}><planeGeometry args={[1.15, 0.9]} /><meshBasicMaterial color="#000" /></mesh>
      <mesh position={[0.55, -0.5, 0.035]} rotation={[Math.PI / 2, 0, 0]} geometry={g.boton} material={PLAST2} /><mesh position={[0.44, -0.5, 0.032]}><sphereGeometry args={[0.012, 12, 12]} /><meshBasicMaterial color={e > 0 ? new THREE.Color('#58ff8a').multiplyScalar(2.5) : '#112'} toneMapped={false} /></mesh></group>
    <mesh geometry={g.cuello} material={PLAST2} position={[0, 0.15, -0.55]} /><mesh geometry={g.base} material={PLAST} position={[0, 0.05, -0.5]} castShadow receiveShadow />
    {torre ? <group position={[-1.12, 0.58, -0.6]} rotation={[0, 0.12, 0]}><mesh geometry={g.torre} material={PLAST} castShadow receiveShadow />{[0.42, 0.26].map((y) => <mesh key={y} geometry={g.tapa} material={PLAST2} position={[0, y, 0.55]} />)}<mesh position={[0, -0.1, 0.56]} rotation={[Math.PI / 2, 0, 0]} geometry={g.boton} material={OSC} /></group> : null}
  </group>);
};
const FILAS = ['1234567890?¡', 'QWERTYUIOP´+', 'ASDFGHJKLÑ{}', '<ZXCVBNM,.-⌫'];
const geoTecla = memo(() => { const g = caja(0.074, 0.05, 0.074, 0.012, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.84); p.setZ(i, p.getZ(i) * 0.84 - 0.004); } g.computeVertexNormals(); return g; });
const ROT: Record<string, THREE.Material> = {};
const rotulo = (s: string) => (ROT[s] ??= new THREE.MeshStandardMaterial({map: lienzo(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.fillStyle = '#1d1c1a'; g.font = '600 34px Archivo'; g.textAlign = 'left'; g.fillText(s, 10, 40); }), transparent: true, roughness: 0.6}));
/** teclas = letra -> cuánto está hundida (0..1) */
export const Teclado: React.FC<{p?: V; rot?: V; teclas?: Record<string, number>}> = ({p = [0, 0, 0.42], rot = [0, 0, 0], teclas = {}}) => {
  const fondo = useMemo(() => caja(1.22, 0.05, 0.5, 0.02), []), esp = useMemo(() => caja(0.46, 0.05, 0.074, 0.012), []);
  return (<group position={p} rotation={rot}><mesh geometry={fondo} material={PLAST2} position={[0, 0.025, 0]} receiveShadow castShadow />
    {FILAS.map((f, j) => [...f].map((c, i) => { const y = 0.075 - 0.024 * (teclas[c] ?? 0); return <group key={c + i} position={[-0.5 + i * 0.086 + j * 0.02, y, -0.165 + j * 0.086]}><mesh geometry={geoTecla()} material={PLAST} castShadow receiveShadow /><mesh position={[0, 0.0256, -0.004]} rotation={[-Math.PI / 2, 0, 0]} material={rotulo(c)}><planeGeometry args={[0.056, 0.056]} /></mesh></group>; }))}
    <mesh geometry={esp} material={PLAST} position={[0, 0.075 - 0.024 * (teclas[' '] ?? 0), 0.178]} castShadow receiveShadow /></group>);
};
const persiana = memo(() => lienzo(256, 256, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.filter = 'blur(2px)'; g.fillStyle = '#fff'; for (let i = 0; i < 9; i++) g.fillRect(40, 30 + i * 22, 82, 12); for (let i = 0; i < 9; i++) g.fillRect(134, 30 + i * 22, 82, 12); }));
const mapaPared = memo(() => lienzo(1024, 700, (g) => { g.fillStyle = '#c9bd9c'; g.fillRect(0, 0, 1024, 700); g.strokeStyle = '#5a4e38'; g.fillStyle = '#b5a783'; g.lineWidth = 2; for (const e of ESTADOS) for (const q of e.p) { g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x * 1.02 + 10, y * 1.02 + 40) : g.moveTo(x * 1.02 + 10, y * 1.02 + 40))); g.closePath(); g.fill(); g.stroke(); } }));
/** cuarto de noche: escritorio, luna por la persiana y el resplandor del monitor */
export const Cuarto: React.FC<{t: number; img: THREE.Texture | null; e?: number; k?: number; teclas?: Record<string, number>; luna?: number; balon?: boolean}> = ({t, img, e = 1, k, teclas, luna = 1, balon = true}) => {
  const mesa = useMemo(() => new THREE.MeshPhysicalMaterial({map: tex('hardwood2_diffuse'), bumpMap: tex('hardwood2_bump'), roughnessMap: tex('hardwood2_roughness'), bumpScale: 1.2, color: '#7a5a45', roughness: 0.8, clearcoat: 0.25, clearcoatRoughness: 0.4}), []);
  const blanco = useMemo(() => { const o = new THREE.Object3D(); o.position.set(-0.2, 0.7, -0.9); return o; }, []), taza = useMemo(() => new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.135, 0.02], [0.14, 0.3], [0.128, 0.3], [0.12, 0.05], [0, 0.04]].map(([x, y]) => new THREE.Vector2(x, y)), 40), []);
  const g = cl(e) * 1; return (<group>
    <mesh material={mesa} position={[0, -0.05, 0]} receiveShadow><boxGeometry args={[5, 0.1, 2.6]} /></mesh>
    <mesh position={[0, 1.6, -1.35]} receiveShadow><planeGeometry args={[9, 5]} /><meshStandardMaterial color="#39435c" roughness={0.95} /></mesh>
    <mesh position={[0.95, 1.85, -1.33]} rotation={[0, 0, -0.02]} receiveShadow><planeGeometry args={[1.35, 0.92]} /><meshStandardMaterial map={mapaPared()} roughness={0.95} /></mesh>
    <Computadora t={t} img={img} e={e} k={k} /><Teclado teclas={teclas} />
    {balon ? <Balon p={[1.12, 0.205, -0.1]} rot={[0.2, 0.5, 1.45]} s={0.34} /> : null}
    <mesh geometry={taza} position={[0.86, 0, 0.42]} castShadow receiveShadow><meshPhysicalMaterial color="#8e1b26" roughness={0.3} clearcoat={0.8} side={THREE.DoubleSide} /></mesh><mesh position={[1.01, 0.16, 0.42]}><torusGeometry args={[0.075, 0.017, 10, 28]} /><meshPhysicalMaterial color="#8e1b26" roughness={0.3} clearcoat={0.8} /></mesh>
    {[0, 1, 2, 3].map((i) => <mesh key={i} position={[-0.98 + i * 0.012, 0.012 + i * 0.012, 0.42]} rotation={[0, 0.25 + i * 0.09, 0]} receiveShadow castShadow><boxGeometry args={[0.5, 0.01, 0.66]} /><meshStandardMaterial color={['#c9c4b6', '#d8d4c8', '#cfcabc', '#e2dfd5'][i]} roughness={0.95} /></mesh>)}
    <primitive object={blanco} /><spotLight position={[-3.4, 3.6, 3.2]} target={blanco} angle={0.42} penumbra={0.3} intensity={95 * luna} color="#7fa2ff" map={persiana()} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} distance={14} />
    <pointLight position={[0, 0.85, 0.12]} intensity={1.15 * g} color="#9dbcff" distance={5} decay={1.7} /><pointLight position={[2.6, 1.6, 1.2]} intensity={1.6} color="#ff9a55" distance={5} /><ambientLight intensity={0.05} color="#6c86c8" />
  </group>);
};

/* ═════ jugador de espaldas, número 17 ═════ */
const geoCuerpo = memo(() => {
  const P = (x: Partial<Prim> & Pick<Prim, 'a'>): Prim => ({hueso: 'c', color: '#fff', ruido: [0.03, 5], ...x}) as Prim;
  const par = (f: (s: number) => Prim[]) => [1, -1].flatMap(f);
  const f = campo([P({a: [0, -0.62, 0], e: [0.44, 0.74, 0.29], k: 0.16}), P({a: [0, -0.04, -0.01], e: [0.42, 0.2, 0.27], k: 0.2}), P({a: [0, -1.25, 0], e: [0.37, 0.3, 0.28], k: 0.12}), P({a: [0, 0.16, 0.0], b: [0, 0.4, 0.02], r1: 0.17, r2: 0.16, k: 0.1, ruido: undefined}),
    ...par((s) => [P({a: [0.45 * s, -0.13, 0], e: [0.36, 0.235, 0.33], k: 0.09}), P({a: [0.68 * s, -0.24, 0], b: [0.8 * s, -0.72, 0.02], r1: 0.2, r2: 0.155, k: 0.08}), P({a: [0.8 * s, -0.7, 0.02], b: [0.76 * s, -1.3, 0.14], r1: 0.13, r2: 0.085, k: 0.03, ruido: undefined}), P({a: [0.755 * s, -1.4, 0.17], e: [0.085, 0.14, 0.1], k: 0.05, ruido: undefined}), P({a: [0.21 * s, -1.4, 0], b: [0.27 * s, -2.35, 0.03], r1: 0.27, r2: 0.18, k: 0.12})])]);
  const {pos, nor, idx} = mallar(f, [-1.15, -2.55, -0.6], [1.15, 0.6, 0.6], 0.026), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); return g;
});
const matCuerpo = memo(() => {
  const dors = lienzo(1024, 1024, (g) => { g.clearRect(0, 0, 1024, 1024); g.textAlign = 'center'; const h = g as unknown as {fontStretch: string}; h.fontStretch = 'condensed'; g.lineJoin = 'round'; g.font = '800 128px Archivo'; g.fillStyle = '#f4f6fa'; g.fillText('ALLEN', 512, 235); g.font = '900 600px Archivo'; g.lineWidth = 34; g.strokeStyle = '#c8142a'; g.strokeText('17', 512, 760); g.fillText('17', 512, 760); });
  const m = new THREE.MeshPhysicalMaterial({roughness: 0.72, sheen: 0.18, sheenRoughness: 0.5, sheenColor: new THREE.Color('#5f86ff')});
  m.onBeforeCompile = (s) => { s.uniforms.uD = {value: dors}; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform sampler2D uD;\n      float hh(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.72))) * 43758.54); } float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }\n      float pl(vec3 p){ float a = vn(p + vn(p * .6) * 1.6); return .65 * (1. - abs(2. * a - 1.)) + .35 * vn(p * 2.3); }').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 az = vec3(.006, .032, .17), c = az; float ax = abs(vP.x); if (vP.y < -1.12 && ax < .6) c = vec3(.62, .64, .68); if (vP.y < -1.08 && vP.y > -1.15 && ax < .6) c = vec3(.45, .01, .03);
      if (ax > .6 && vP.y < -.66) c = vec3(.36, .2, .13); if (ax > .6 && vP.y < -.6 && vP.y > -.66) c = vec3(.55, .02, .04); if (vP.y > .13 && ax < .2) c = vec3(.3, .17, .11);
      vec2 q = vec2(vP.x / .98 + .5, (vP.y + 1.04) / .98); if (vP.z > 0. && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) { vec4 d = texture2D(uD, q); c = mix(c, d.rgb, d.a); }
      float plg = pl(vP * vec3(7., 3.2, 7.)); c *= .72 + .5 * plg; float mal = .86 + .14 * step(.5, fract(vP.x * 70.)) * step(.5, fract(vP.y * 70.)); diffuseColor.rgb = c * mal;`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 if (vP.y < .12 && !(abs(vP.x) > .6 && vP.y < -.66)) { vec3 e = vec3(.02, 0., 0.), k = vec3(7., 3.2, 7.); float b0 = pl(vP * k); vec3 g3 = vec3(pl((vP + e.xyy) * k) - b0, pl((vP + e.yxy) * k) - b0, pl((vP + e.yyx) * k) - b0) / .02; normal = normalize(normal - (viewMatrix * vec4(g3, 0.)).xyz * .075); }`); };
  return m;
});
export const Jugador: React.FC<{p?: V; rot?: V; s?: number; cabeza?: V}> = ({p = [0, 0, 0], rot = [0, 0, 0], s = 1, cabeza = [0, 0, 0]}) => <group position={p} rotation={rot} scale={s}><mesh geometry={geoCuerpo()} material={matCuerpo()} castShadow /><Casco p={[0, 0.5, 0.02]} rot={cabeza} s={0.325} /></group>;

/* ═════ trofeos de diseño propio (no son réplicas) ═════ */
const ORO1 = new THREE.MeshPhysicalMaterial({color: '#e2a640', metalness: 1, roughness: 0.17, clearcoat: 0.5}), PLATA = new THREE.MeshPhysicalMaterial({color: '#dbe2ea', metalness: 1, roughness: 0.15, clearcoat: 0.6}), MARMOL = new THREE.MeshPhysicalMaterial({color: '#07080b', roughness: 0.12, clearcoat: 1});
const aspa = memo(() => { const s = new THREE.Shape(); s.moveTo(0.42, 0); s.bezierCurveTo(0.5, 0.5, 0.16, 0.8, 0.2, 1.3); s.bezierCurveTo(0.24, 1.7, 0.6, 1.85, 0.62, 2.35); s.bezierCurveTo(0.5, 2.0, 0.12, 1.8, 0.1, 1.3); s.bezierCurveTo(0.08, 0.8, 0.3, 0.5, 0.2, 0); const g = new THREE.ExtrudeGeometry(s, {depth: 0.05, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.02, bevelSegments: 4, curveSegments: 40}); g.translate(0, 0, -0.025); return g; });
const placa = memo(() => lienzo(1024, 200, (g) => { g.fillStyle = '#c8923a'; g.fillRect(0, 0, 1024, 200); g.fillStyle = '#1a1005'; g.textAlign = 'center'; g.font = '800 74px Archivo'; g.fillText('JUGADOR MÁS VALIOSO', 512, 92); g.font = '600 60px Archivo'; g.fillText('TEMPORADA 2024', 512, 166); }));
export const TrofeoMVP: React.FC<{p?: V; giro?: number; s?: number}> = ({p = [0, 0, 0], giro = 0, s = 1}) => (<group position={p} rotation={[0, giro, 0]} scale={s}>
  <mesh material={MARMOL} position={[0, 0.2, 0]}><cylinderGeometry args={[0.72, 0.8, 0.4, 64]} /></mesh><mesh material={ORO1} position={[0, 0.42, 0]}><cylinderGeometry args={[0.6, 0.66, 0.06, 64]} /></mesh>
  {[0, 1, 2].map((i) => <mesh key={i} geometry={aspa()} material={ORO1} position={[0, 0.44, 0]} rotation={[0, (i * Math.PI * 2) / 3, 0]} />)}
  <group position={[0, 2.95, 0]} scale={0.88} rotation={[0, 0, 0.12]}><mesh geometry={geoBalon()} material={ORO1} /><mesh geometry={geoCinta()} material={ORO1} /></group></group>);
export const Placa: React.FC<{p: V; w?: number}> = ({p, w = 0.9}) => <mesh position={p}><planeGeometry args={[w, w * 0.195]} /><meshPhysicalMaterial map={placa()} metalness={0.7} roughness={0.3} /></mesh>;
const colum = memo(() => new THREE.LatheGeometry([[0.62, 0], [0.62, 0.08], [0.5, 0.13], [0.42, 0.2], [0.26, 0.5], [0.17, 1.0], [0.13, 1.45], [0.2, 1.53], [0.05, 1.62]].map(([x, y]) => new THREE.Vector2(x, y)), 6).toNonIndexed());
export const TrofeoPlata: React.FC<{p?: V; giro?: number; s?: number}> = ({p = [0, 0, 0], giro = 0, s = 1}) => { const c = colum(); if (!c.userData.n) { c.computeVertexNormals(); c.userData.n = 1; } return <group position={p} rotation={[0, giro, 0]} scale={s}><mesh geometry={c} material={PLATA} /><group position={[0, 2.02, 0]} rotation={[0, 0, 1.12]} scale={0.72}><mesh geometry={geoBalon()} material={PLATA} /><mesh geometry={geoCinta()} material={PLATA} /></group></group>; };

/* ═════ campo ═════ */
export const Postes: React.FC<{p?: V; s?: number; color?: string; rot?: number}> = ({p = [0, 0, 0], s = 1, color = '#d8b13a', rot = 0}) => { const T: [V, V, number][] = [[[0, 0, -1.6], [0, 1.7, -1.6], 0.13], [[0, 1.7, -1.6], [0, 3.05, 0], 0.13], [[-2.82, 3.05, 0], [2.82, 3.05, 0], 0.085], [[-2.82, 3.05, 0], [-2.82, 11, 0], 0.06], [[2.82, 3.05, 0], [2.82, 11, 0], 0.06]];
  return <group position={p} scale={s} rotation={[0, rot, 0]}>{T.map(([a, b, R], i) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); return <mesh key={i} position={A.clone().add(B).multiplyScalar(0.5)} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())}><cylinderGeometry args={[R, R, d.length(), 16]} /><meshStandardMaterial color={color} roughness={0.55} metalness={0.2} /></mesh>; })}</group>; };
export const Sombra: React.FC<{p: V; s?: [number, number]; op?: number; rot?: number}> = ({p, s = [1, 1], op = 0.7, rot = 0}) => <mesh position={p} rotation={[-Math.PI / 2, 0, rot]} scale={[s[0], s[1], 1]}><planeGeometry args={[1, 1]} /><meshBasicMaterial map={sombra()} transparent opacity={op} depthWrite={false} /></mesh>;
const sombra = memo(() => lienzo(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(0.45, 'rgba(0,0,0,.6)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
/** losa de una selección del draft */
const LT = new Map<string, THREE.Texture>();
export const Losa: React.FC<{n: string; p?: V; rot?: V; s?: number; color?: string; luz?: number; sub?: string; pie?: string}> = ({n, p = [0, 0, 0], rot = [0, 0, 0], s = 1, color = '#0a2f86', luz = 1, sub = 'SELECCIÓN', pie = ''}) => {
  const id = [n, color, sub, pie].join('|'); if (!LT.has(id)) LT.set(id, lienzo(720, 1040, (g) => { const h = g as unknown as {fontStretch: string}; const q = g.createLinearGradient(0, 0, 0, 1040); q.addColorStop(0, color); q.addColorStop(1, '#03060f'); g.fillStyle = q; g.fillRect(0, 0, 720, 1040); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(56, 150, 608, 3); g.fillRect(56, 890, 608, 3); g.textAlign = 'center'; g.font = '700 50px Archivo'; g.fillText(sub, 360, 118); h.fontStretch = 'extra-condensed'; g.font = `900 ${n.length > 2 ? 420 : 640}px Archivo`; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(n, 360, 535, 640); g.textBaseline = 'alphabetic'; h.fontStretch = 'normal'; g.font = '700 50px Archivo'; g.fillText(pie, 360, 970, 620); }));
  const g = useMemo(() => caja(1.44, 2.08, 0.14, 0.03), []); return s < 0.01 ? null : <group position={p} rotation={rot} scale={s}><mesh geometry={g}><meshPhysicalMaterial color="#0a1226" roughness={0.25} metalness={0.5} clearcoat={1} /></mesh><mesh position={[0, 0, 0.0715]}><planeGeometry args={[1.38, 2.0]} /><meshPhysicalMaterial map={LT.get(id)} emissiveMap={LT.get(id)} emissive="#fff" emissiveIntensity={0.75 * luz} roughness={0.3} clearcoat={0.6} /></mesh></group>;
};

/* ═════ mapa ═════ */
const E = 0.02, mx = (x: number) => (x - 487.5) * E, mz = (y: number) => (y - 305) * E;
export const pt = (c: number[], y = 0): V => [mx(c[0]), y, mz(c[1])];
export const PT = PUNTOS as unknown as Record<string, number[]> & {u: number[][]};
const geoEst = memo(() => { const ex = (f: (n: string) => boolean, d: number) => { const l: THREE.BufferGeometry[] = [], b: number[] = []; for (const e of ESTADOS) if (f(e.n)) for (const q of e.p) { const s = new THREE.Shape(q.map(([x, y]) => new THREE.Vector2(mx(x), -mz(y)))); const g = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: false}); g.rotateX(-Math.PI / 2); l.push(g); q.forEach(([x, y], i) => { const w = q[(i + 1) % q.length]; b.push(mx(x), d + 0.004, mz(y), mx(w[0]), d + 0.004, mz(w[1])); }); } const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(b, 3)); return {g: mergeGeometries(l)!, b: lg}; };
  return {resto: ex((n) => n !== 'Wyoming', 0.1), wyo: ex((n) => n === 'Wyoming', 0.1)}; });
const arcos = memo(() => PT.u.map((c, i) => { const a = pt(PT.Reedley, 0.12), b = pt(c, 0.12), d = Math.hypot(a[0] - b[0], a[2] - b[2]), h = 0.35 + d * 0.3; return {b, i, orden: 0.25 * (d / 16) + 0.75 * azar(i + 3), g: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length: 13}, (_, k) => { const q = k / 12; return new THREE.Vector3(mix(a[0], b[0], q), a[1] + Math.sin(q * Math.PI) * h, mix(a[2], b[2], q)); })), 48, 0.0085, 5)}; }));
/** envio: 0→1 salida escalonada de correos; wyo: 0→1 Wyoming se levanta y responde; apaga: 0→1 se apagan los demás */
export const Mapa: React.FC<{t: number; envio?: number; wyo?: number; apaga?: number; linea?: number}> = ({t, envio = 0, wyo = 0, apaga = 0, linea = 0.5}) => { const g = geoEst(), W = pt(PT.Laramie); return (<group>
  <mesh geometry={g.resto.g}><meshPhysicalMaterial color="#0a1836" roughness={0.42} metalness={0.35} clearcoat={0.5} clearcoatRoughness={0.3} /></mesh><lineSegments geometry={g.resto.b}><lineBasicMaterial color="#6f97e8" transparent opacity={linea * (1 - 0.6 * wyo)} /></lineSegments>
  <group scale={[1, 1 + 7 * wyo, 1]}><mesh geometry={g.wyo.g}><meshPhysicalMaterial color={new THREE.Color('#0a1836').lerp(new THREE.Color('#e9eefc'), wyo * 0.45)} emissive="#7fa4ff" emissiveIntensity={0.12 * wyo} roughness={0.35} metalness={0.2} clearcoat={0.6} /></mesh><lineSegments geometry={g.wyo.b}><lineBasicMaterial color={wyo > 0.1 ? '#ffffff' : '#6f97e8'} transparent opacity={0.55 + 0.4 * wyo} /></lineSegments></group>
  <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[90, 90]} /><meshPhysicalMaterial color="#02040a" roughness={0.3} metalness={0.4} /></mesh>
  <Destello p={pt(PT.Reedley, 0.16)} s={0.55 + 0.06 * Math.sin(t * 5)} color="#ffffff" op={1 - apaga * 0.7} k={2} />
  {envio > 0 ? arcos().map(({b, i, orden, g: a}) => { const k = cl((envio - orden * 0.72) / 0.28); if (k <= 0) return null; const viva = 1 - apaga; a.setDrawRange(0, Math.floor(48 * k) * 30); return <group key={i}><mesh geometry={a}><meshBasicMaterial color={new THREE.Color('#5e8dff').multiplyScalar(1.1)} transparent opacity={(0.5 - 0.28 * k) * viva + 0.03} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>{k < 1 ? <Punta g={a} k={k} /> : <Destello p={b} s={0.2 + 0.5 * cl(1 - (envio - orden * 0.72 - 0.28) * 9)} color="#c9d9ff" op={0.95 * viva + 0.05} k={1.6} />}</group>; }) : null}
  {wyo > 0.01 ? <Destello p={[W[0], 0.85 * wyo + 0.1, W[2]]} s={0.8 * wyo} color="#ffffff" op={0.9 * wyo} k={2} /> : null}
</group>); };
const Punta: React.FC<{g: THREE.TubeGeometry; k: number}> = ({g, k}) => { const p = (g.parameters.path as THREE.Curve<THREE.Vector3>).getPoint(k); return <Destello p={[p.x, p.y, p.z]} s={0.17} color="#ffffff" k={3} />; };

/** trazo luminoso 3D: k = cuánto se ha dibujado */
export const Trazo: React.FC<{pts: V[]; k: number; R?: number; color?: string; brillo?: number; op?: number}> = ({pts, k, R = 0.03, color = '#fff', brillo = 1.5, op = 1}) => { const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 120, R, 8), [JSON.stringify(pts), R]); g.setDrawRange(0, Math.floor(120 * cl(k)) * 48); return k <= 0 ? null : <mesh geometry={g}><meshBasicMaterial color={new THREE.Color(color).multiplyScalar(brillo)} transparent opacity={op} toneMapped={false} depthWrite={false} /></mesh>; };
