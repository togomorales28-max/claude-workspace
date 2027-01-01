// Casco, fichas tácticas, balón, trayectorias, marcador y partículas.
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {staticFile} from 'remotion';
import {ANTON, azar, BC, cl, gs, mix, r, type V} from '../lib';
import {Destello, lienzo, Mancha, uno} from './base';

/* ── equipos: colores e iniciales, sin logotipos oficiales ── */
export type Eq = 'CIN' | 'BAL';
export const EQ = {
  CIN: {n: 'BENGALS', casco: '#fb4f14', franja: '#101012', filete: '#101012', letras: '#101012', borde: '#fff6e6', mascara: '#17171a', rug: 0.24, metal: 0.25, luz: '#ff5a18'},
  BAL: {n: 'RAVENS', casco: '#140f1f', franja: '#4a22a8', filete: '#c9a24a', letras: '#6b3fe0', borde: '#f3e6c4', mascara: '#141318', rug: 0.26, metal: 0.45, luz: '#7a4bff'},
};
const PIEZA: Record<string, THREE.BufferGeometry> = {};
export const cargarCasco = async () => { const L = new GLTFLoader(); for (const [f, pre] of [['casco', ''], ['casco_ligero', 'l_']]) { const g = await L.loadAsync(staticFile(`modelos/${f}.glb`)); g.scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.updateWorldMatrix(true, false); PIEZA[pre + o.name.split('.')[0]] = o.geometry; } }); } };

const ESC = 2.4;
const letras = (eq: Eq) => lienzo(1024, 1024, (g) => { const d = EQ[eq]; g.font = '270px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.translate(617, 427); g.transform(1, 0, -0.16, 1, 0, 0); g.lineWidth = 30; g.strokeStyle = d.borde; g.strokeText(eq, 0, 0); g.fillStyle = d.letras; g.fillText(eq, 0, 0); });
/** rayones, polvo y golpes de casco usado */
const desgaste = () => uno('desgaste', () => { const t = lienzo(1024, 1024, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 150; i++) { const x = azar(i) * 1024, y = azar(i + 0.4) * 1024, a = azar(i + 0.7) * 6.28, l = 14 + azar(i + 0.2) ** 3 * 190; g.strokeStyle = `rgba(255,0,0,${0.25 + azar(i + 0.9) * 0.6})`; g.lineWidth = 0.8 + azar(i + 0.1) * 1.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 8, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,255,0,${azar(i) * 0.5})`; g.fillRect(azar(i + 0.3) * 1024, azar(i + 0.6) * 1024, 1.6, 1.6); } }, true, 2); t.colorSpace = THREE.NoColorSpace; return t; });
const pintura = (eq: Eq) => uno('pin' + eq, () => {
  const d = EQ[eq], m = new THREE.MeshPhysicalMaterial({color: '#fff', metalness: d.metal, roughness: d.rug, clearcoat: 1, clearcoatRoughness: 0.05, vertexColors: true, side: THREE.DoubleSide});
  const u = {uC: {value: new THREE.Color(d.casco)}, uF: {value: new THREE.Color(d.franja)}, uB: {value: new THREE.Color(d.filete)}, uL: {value: letras(eq)}, uR: {value: desgaste()}};
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vNo=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vNo;uniform vec3 uC,uF,uB;uniform sampler2D uL,uR;vec3 uso;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        bool dentro = dot(normalize(vNo), normalize(vP-vec3(0.,-.2,0.))) < 0.0;
        float lado=step(.55,abs(vNo.x)); uso=texture2D(uR, mix(vP.xz,vP.zy,lado)*.42+.5).rgb;
        vec3 col = uC; float ax = abs(vP.x); col *= .93+.25*uso.g;
        col = mix(col, uF, 1.-smoothstep(.078,.086,ax)); col = mix(col, uB, smoothstep(.095,.1,ax)-smoothstep(.125,.13,ax));
        vec4 l = texture2D(uL, vec2(.5 - sign(vP.x)*vP.z/${ESC.toFixed(1)}, vP.y/${ESC.toFixed(1)}+.5)); if (ax > .4) col = mix(col, l.rgb, l.a);
        col = mix(col, col*.45+vec3(.16), uso.r*.55); if (dentro) col = vec3(.022);
        diffuseColor.rgb = col * mix(1., vColor.r, dentro ? 1. : .75);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.8,uso.r);if (dentro) roughnessFactor = .95;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoatRoughness=mix(.05+.07*uso.g,.5,uso.r);'); };
  m.customProgramCacheKey = () => 'casco'; return m;
});
const M = () => uno('matsCasco', () => ({goma: new THREE.MeshStandardMaterial({color: '#1b1b1e', roughness: 0.6, vertexColors: true}), metal: new THREE.MeshStandardMaterial({color: '#dfe3e8', metalness: 1, roughness: 0.22, vertexColors: true}), hule: new THREE.MeshPhysicalMaterial({color: '#f1ece2', roughness: 0.35, clearcoat: 0.6, vertexColors: true}), tela: new THREE.MeshStandardMaterial({color: '#24252b', roughness: 0.95, vertexColors: true}),
  CIN: new THREE.MeshStandardMaterial({color: '#2a2a2f', metalness: 0.85, roughness: 0.3, vertexColors: true}), BAL: new THREE.MeshStandardMaterial({color: '#2a2633', metalness: 0.85, roughness: 0.3, vertexColors: true})}));
export type PCasco = {eq: Eq; p?: V; rot?: V; s?: number; aplasta?: number; ojos?: string; ojosI?: number};
export const Casco: React.FC<PCasco & {children?: React.ReactNode}> = ({eq, p = [0, 0, 0], rot = [0, 0, 0], s = 1, aplasta = 1, ojos, ojosI = 1, children}) => s < 0.002 ? null : (
  <group position={p} rotation={rot} scale={[s * (2 - aplasta), s * aplasta, s * (2 - aplasta)]}>
    <mesh geometry={PIEZA.pintura} material={pintura(eq)} castShadow /><mesh geometry={PIEZA.mascara} material={M()[eq]} castShadow /><mesh geometry={PIEZA.goma} material={M().goma} /><mesh geometry={PIEZA.metal} material={M().metal} /><mesh geometry={PIEZA.blanco} material={M().hule} /><mesh geometry={PIEZA.tela} material={M().tela} />
    <mesh position={[0, -0.12, -0.05]} scale={[0.72, 0.72, 0.8]}><sphereGeometry args={[1, 24, 18]} /><meshBasicMaterial color="#040506" /></mesh>
    {ojos ? [1, -1].map((k) => <mesh key={k} position={[0.25 * k, -0.2, 0.78]} rotation={[0, 0, k * 0.45]} scale={[0.17, 0.05, 0.05]}><sphereGeometry args={[1, 16, 10]} /><meshBasicMaterial color={new THREE.Color(ojos).multiplyScalar(ojosI)} /></mesh>) : null}
    {children}
  </group>);

/* ── ficha táctica: disco metálico con casco encima ── */
const ligera = (eq: Eq) => uno('lig' + eq, () => { const d = EQ[eq], m = new THREE.MeshStandardMaterial({color: '#fff', roughness: 0.28, metalness: 0.3, vertexColors: true}); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, {uC: {value: new THREE.Color(eq === 'BAL' ? '#3b1c8c' : d.casco)}, uF: {value: new THREE.Color(eq === 'BAL' ? '#0d0a14' : d.franja)}}); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;uniform vec3 uC,uF;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(uF,uC,smoothstep(.10,.12,abs(vP.x)))*mix(1.,vColor.r,.8);'); }; m.customProgramCacheKey = () => 'lig'; return m; });
const disco = () => uno('disco', () => new THREE.LatheGeometry([[0, 0.34], [0.93, 0.34], [0.99, 0.3], [1.04, 0.3], [1.1, 0.24], [1.1, 0.08], [1.03, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 36));
const mDisco = (eq: Eq) => uno('mDisco' + eq, () => new THREE.MeshStandardMaterial({color: '#33333b', metalness: 0.95, roughness: 0.3}));
const numero = (n: string, eq: Eq, c = '#fff6e6') => uno(`num${n}${eq}${c}`, () => lienzo(256, 256, (g) => { g.font = '190px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = eq === 'CIN' ? '#1a0b04' : '#12081f'; g.strokeText(n, 128, 138); g.fillStyle = c; g.fillText(n, 128, 138); }));
export type PFicha = {eq: Eq; p: V; giro?: number; s?: number; n?: string; aro?: number; aroC?: string; cae?: number; gris?: number; lado?: number; num?: number};
/** giro: hacia dónde mira (0 = +z). aro: anillo de luz de jugador clave. cae: 0..1 volcada */
export const Ficha: React.FC<PFicha> = ({eq, p, giro = 0, s = 1, n, aro = 0, aroC, cae = 0, lado = 1, num = 1}) => { const cam = useThree((q) => q.camera), haciaZ = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).z > 0.05, sg = haciaZ ? -1 : 1; return s < 0.01 ? null : (
  <group position={p} scale={s}>
    <Mancha p={[0, 0.02, 0]} s={3.6} sombra op={0.55} />
    {aro > 0.01 ? <><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}><ringGeometry args={[1.32, 1.5, 48]} /><meshBasicMaterial color={new THREE.Color(aroC ?? EQ[eq].luz).multiplyScalar(2.6)} transparent opacity={aro} depthWrite={false} /></mesh><Mancha p={[0, 0.04, 0]} s={6} color={aroC ?? EQ[eq].luz} op={aro * 0.55} /></> : null}
    <group rotation={[0, giro, 0]}><group rotation={[-cae * 1.45, 0, 0]}>
      <mesh geometry={disco()} material={mDisco(eq)} castShadow receiveShadow /><mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.1, 0.07, 8, 40]} /><meshStandardMaterial color={EQ[eq].luz} emissive={EQ[eq].luz} emissiveIntensity={0.9} /></mesh>
      <group position={[0, 1.22, 0]} scale={0.95}><mesh geometry={PIEZA.l_pintura} material={ligera(eq)} castShadow /><mesh geometry={PIEZA.l_mascara} material={M()[eq]} /><mesh position={[0, -0.12, -0.05]} scale={[0.7, 0.7, 0.78]}><sphereGeometry args={[1, 12, 8]} /><meshBasicMaterial color="#050507" /></mesh></group>
    </group></group>
    {n ? <mesh position={[lado * sg * 2.15, 0.09, 0.2]} rotation={[-Math.PI / 2, 0, haciaZ ? Math.PI : 0]} scale={2.1 * num}><planeGeometry args={[1, 1]} /><meshBasicMaterial map={numero(n, eq)} transparent depthWrite={false} color={new THREE.Color(1.25, 1.25, 1.25)} /></mesh> : null}
  </group>); };

/* ── balón ── */
const cuero = () => uno('cuero', () => { const t = lienzo(512, 512, (g) => { g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 7000; i++) { const x = azar(i) * 512, y = azar(i + 0.5) * 512; g.fillStyle = i % 2 ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(x, y, 2.3, 0, 7); g.fill(); } }, true, 2); t.repeat.set(5, 3); t.colorSpace = THREE.NoColorSpace; return t; });
const perfil = (y: number) => 0.6 * Math.max(0, 1 - y * y) ** 0.72;
/** eje largo del balón = z local. giro = vueltas sobre su eje (espiral) */
export const Balon: React.FC<{p: V; dir?: V; giro?: number; s?: number; brillo?: number}> = ({p, dir = [0, 0, 1], giro = 0, s = 0.3, brillo = 0}) => {
  const g = uno('balon', () => new THREE.LatheGeometry(Array.from({length: 33}, (_, i) => new THREE.Vector2(perfil(-1 + i / 16) + 0.0001, -1 + i / 16)), 36)), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
  const m = uno('mBalon', () => ({c: new THREE.MeshStandardMaterial({color: '#8a3f1c', roughness: 0.55, bumpMap: cuero(), bumpScale: 1.6}), h: new THREE.MeshStandardMaterial({color: '#f6efe2', roughness: 0.7}), cost: new THREE.MeshStandardMaterial({color: '#3a180a', roughness: 0.8})}));
  m.c.emissive.set('#ff6a20'); m.c.emissiveIntensity = brillo;
  return <group position={p} quaternion={q} scale={s}><group rotation={[0, giro * Math.PI * 2, 0]}>
    <mesh geometry={g} material={m.c} castShadow />
    {[0, 1, 2, 3].map((i) => <mesh key={i} geometry={uno('costura', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length: 17}, (_, k) => { const y = -0.97 + (k * 1.94) / 16; return new THREE.Vector3(0, y, perfil(y)); })), 24, 0.011, 5))} material={m.cost} rotation={[0, (i * Math.PI) / 2, 0]} />)}
    <mesh position={[0, 0, 0.605]} material={m.h}><boxGeometry args={[0.035, 0.72, 0.03]} /></mesh>
    {[-0.3, -0.21, -0.12, -0.03, 0.06, 0.15, 0.24, 0.33].map((y) => <mesh key={y} position={[0, y, 0.602]} material={m.h}><boxGeometry args={[0.2, 0.03, 0.045]} /></mesh>)}
  </group></group>;
};
/** parábola con gravedad real: posición y tangente en k ∈ 0..1 */
export const parabola = (a: V, b: V, h: number, k: number) => { const p: V = [mix(a[0], b[0], k), mix(a[1], b[1], k) + 4 * h * k * (1 - k), mix(a[2], b[2], k)]; const d: V = [b[0] - a[0], b[1] - a[1] + 4 * h * (1 - 2 * k), b[2] - a[2]]; return {p, d}; };

/* ── trayectorias luminosas ── */
const mTraza = (c: string, i: number) => new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {k0: {value: 0}, k1: {value: 1}, t: {value: 0}, op: {value: 1}, c: {value: new THREE.Color(c).multiplyScalar(i)}, guion: {value: 0}}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k0,k1,t,op,guion;uniform vec3 c;varying vec2 u;void main(){if(u.x>k1||u.x<k0)discard;float b=smoothstep(0.,.25,u.y)*smoothstep(1.,.75,u.y);float cola=smoothstep(k0,k0+.35*(k1-k0)+.0001,u.x);float punta=smoothstep(k1-.06,k1,u.x);float g=mix(1.,smoothstep(.35,.45,abs(fract(u.x*14.-t*1.6)-.5)*2.),guion);gl_FragColor=vec4(c*(b*(.35+.65*cola)*g+punta*1.6*b)*op,1.);}'});
/** arco del balón en el aire */
export const Arco: React.FC<{a: V; b: V; h: number; k: number; k0?: number; color?: string; i?: number; op?: number; R?: number}> = ({a, b, h, k, k0 = 0, color = '#ffb347', i = 2.2, op = 1, R = 0.09}) => {
  if (k <= 0 || op <= 0.01) return null; const id = `arco${a}${b}${h}${color}${R}`, g = uno(id, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length: 24}, (_, q) => new THREE.Vector3(...parabola(a, b, h, q / 23).p))), 64, R, 8)), m = uno('m' + id, () => mTraza(color, i));
  m.uniforms.k1.value = k; m.uniforms.k0.value = k0; m.uniforms.op.value = op; return <mesh geometry={g} material={m} />;
};
/** ruta pintada en el pasto con punta de flecha */
export const Ruta: React.FC<{P: [number, number][]; k: number; color?: string; w?: number; op?: number; t?: number; guion?: boolean; punta?: boolean; i?: number; y?: number}> = ({P, k, color = '#fff6e6', w = 0.42, op = 1, t = 0, guion, punta = true, i = 1.5, y = 0.07}) => {
  if (k <= 0.005 || op <= 0.01) return null;
  const id = `ruta${P}${color}${w}${y}`, {g, c} = uno(id, () => { const c = new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal'), n = 60, pos: number[] = [], uv: number[] = [], ix: number[] = []; for (let q = 0; q <= n; q++) { const p = c.getPointAt(q / n), d = c.getTangentAt(q / n); for (const s of [-1, 1]) { pos.push(p.x + d.z * s * w / 2, y, p.z - d.x * s * w / 2); uv.push(q / n, s < 0 ? 0 : 1); } if (q < n) ix.push(q * 2, q * 2 + 1, q * 2 + 2, q * 2 + 1, q * 2 + 3, q * 2 + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return {g, c}; }), m = uno('m' + id, () => mTraza(color, i));
  m.uniforms.k1.value = k; m.uniforms.op.value = op; m.uniforms.t.value = t; m.uniforms.guion.value = guion ? 1 : 0; const e = c.getPointAt(cl(k)), d = c.getTangentAt(cl(k));
  return <><mesh geometry={g} material={m} renderOrder={2} />{punta ? <mesh position={[e.x, y + 0.01, e.z]} rotation={[-Math.PI / 2, 0, Math.atan2(d.x, d.z) + Math.PI]} scale={w * 2.3}><shapeGeometry args={[uno('punta', () => { const s = new THREE.Shape(); s.moveTo(0, 1); s.lineTo(0.72, -0.4); s.lineTo(0, -0.12); s.lineTo(-0.72, -0.4); s.closePath(); return s; })]} /><meshBasicMaterial color={new THREE.Color(color).multiplyScalar(i)} transparent opacity={op} side={THREE.DoubleSide} depthWrite={false} /></mesh> : null}</>;
};
/** onda de choque en el aire o en el pasto */
export const Onda: React.FC<{p: V; u: number; R?: number; color?: string; vertical?: boolean; d?: number; i?: number}> = ({p, u, R = 9, color = '#fff6e6', vertical, d = 0.7, i = 2.4}) => { if (u <= 0 || u >= d) return null; const k = gs(u, 0, d, 'expo.out'), q = R * k; return <mesh position={p} rotation={vertical ? [0, 0, 0] : [-Math.PI / 2, 0, 0]}><ringGeometry args={[q * 0.86, q, 72]} /><meshBasicMaterial color={new THREE.Color(color).multiplyScalar(i)} transparent opacity={(1 - u / d) ** 1.5} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} /></mesh>; };

/* ── marcador electrónico: gabinete 3D con pantalla de puntos ── */
export type Pinta = (g: CanvasRenderingContext2D, w: number, h: number) => void;
const mPant = (id: string, w: number, h: number) => uno('pant' + id, () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.ShaderMaterial({uniforms: {map: {value: t}, b: {value: 2}, n: {value: new THREE.Vector2(w / 7, h / 7)}}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D map;uniform float b;uniform vec2 n;varying vec2 u;void main(){vec2 f=fract(u*n)-.5;float a=max(fwidth(u.x*n.x),fwidth(u.y*n.y));float p=mix(smoothstep(.5,.34,length(f)),.66,smoothstep(.25,.6,a));vec3 c=texture2D(map,u).rgb;gl_FragColor=vec4(c*b*p*1.25+vec3(.006),1.);}'}); return {c, t, m}; });
/** id distinto por diseño; firma: solo se vuelve a dibujar cuando cambia */
export const Pantalla: React.FC<{id: string; w: number; h: number; pw?: number; ph?: number; pinta: Pinta; firma: string; b?: number; p?: V; rot?: V}> = ({id, w, h, pw = 896, ph, pinta, firma, b = 2, p = [0, 0, 0], rot = [0, 0, 0]}) => { const PH = ph ?? Math.round((pw * h) / w), q = mPant(id, pw, PH) as ReturnType<typeof mPant> & {f?: string}; if (q.f !== firma) { const g = q.c.getContext('2d')!; g.save(); g.fillStyle = '#050507'; g.fillRect(0, 0, pw, PH); pinta(g, pw, PH); g.restore(); q.t.needsUpdate = true; q.f = firma; } q.m.uniforms.b.value = b * 0.56; return <mesh material={q.m} position={p} rotation={rot}><planeGeometry args={[w, h]} /></mesh>; };
export const Marcador: React.FC<{p: V; rot?: V; s?: number; id: string; pinta: Pinta; firma: string; b?: number; w?: number; h?: number; cables?: boolean; children?: React.ReactNode}> = ({p, rot = [0, 0, 0], s = 1, id, pinta, firma, b = 2, w = 14, h = 8.4, cables = true, children}) => (
  <group position={p} rotation={rot} scale={s}>
    <mesh position={[0, 0, -0.85]} castShadow><boxGeometry args={[w + 1, h + 1, 1.5]} /><meshStandardMaterial color="#1b1b21" metalness={0.85} roughness={0.34} /></mesh>
    {[[0, h / 2 + 0.3, w + 1.2, 0.34], [0, -h / 2 - 0.3, w + 1.2, 0.34]].map(([x, y, a, c], i) => <mesh key={i} position={[x, y, 0]}><boxGeometry args={[a, c, 0.5]} /><meshStandardMaterial color="#34343d" metalness={0.9} roughness={0.25} /></mesh>)}{[-1, 1].map((k) => <mesh key={k} position={[k * (w / 2 + 0.3), 0, 0]}><boxGeometry args={[0.34, h + 0.9, 0.5]} /><meshStandardMaterial color="#34343d" metalness={0.9} roughness={0.25} /></mesh>)}
    {[-1, 1].flatMap((a) => [-1, 1].map((c) => <mesh key={`${a}${c}`} position={[a * (w / 2 + 0.3), c * (h / 2 + 0.3), 0.3]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.13, 0.13, 0.12, 6]} /><meshStandardMaterial color="#c9c9cf" metalness={1} roughness={0.25} /></mesh>))}
    {cables ? [-1, 1].map((k) => <mesh key={k} position={[k * w * 0.36, h / 2 + 15.5, -0.8]}><cylinderGeometry args={[0.07, 0.07, 30, 6]} /><meshStandardMaterial color="#55555e" metalness={0.9} roughness={0.4} /></mesh>) : null}
    <Pantalla id={id} w={w} h={h} pinta={pinta} firma={firma} b={b} />{children}
  </group>);
export const txt = (g: CanvasRenderingContext2D, s: string, x: number, y: number, tam: number, c: string, f = ANTON, al: CanvasTextAlign = 'center', max?: number) => { g.font = f === ANTON ? `${tam}px Anton` : `800 ${tam}px "${BC}"`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y + tam * 0.04, max); };
/** pantalla de partido: equipos, marcador y reloj */
export const pintaPartido = (o: {bal: string; cin: string; arriba?: string; reloj?: string; foco?: Eq; alerta?: number}): Pinta => (g, w, h) => {
  txt(g, o.arriba ?? 'AFC NORTE', w / 2, h * 0.115, h * 0.12, '#ffd60a', BC); g.fillStyle = '#2c2c34'; g.fillRect(w * 0.04, h * 0.2, w * 0.92, 5);
  for (const [e, x, v] of [['CIN', 0.26, o.cin], ['BAL', 0.74, o.bal]] as const) { const q = !o.foco || o.foco === e; g.globalAlpha = q ? 1 : 0.4; g.fillStyle = e === 'CIN' ? '#fb4f14' : '#5a2fd0'; g.fillRect(w * (x - 0.2), h * 0.25, w * 0.4, h * 0.14); txt(g, EQ[e].n, w * x, h * 0.318, h * 0.118, '#fff6e6'); txt(g, v, w * x, h * 0.6, h * 0.42, q ? '#fff6e6' : '#b9b3a8'); g.globalAlpha = 1; }
  txt(g, '–', w / 2, h * 0.58, h * 0.24, '#8b8794'); if (o.reloj) txt(g, o.reloj, w / 2, h * 0.9, h * 0.155, o.alerta ? '#ff3b30' : '#ffb000', BC);
};

/* ── partículas que pasan de una figura a otra ── */
const muestra = (f: Pinta, n: number, w: number, h: number, sem: number) => { const c = document.createElement('canvas'); c.width = 448; c.height = Math.round((448 * h) / w); const g = c.getContext('2d')!; f(g, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data, L: number[] = []; for (let i = 0; i < c.width * c.height; i++) if (d[i * 4 + 3] > 120 && d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] > 150) L.push(i); return Array.from({length: n}, (_, k) => { const i = L[Math.floor(azar(k + sem) * L.length)]; return {x: ((i % c.width) / c.width - 0.5) * w, y: (0.5 - Math.floor(i / c.width) / c.height) * h, c: [d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255]}; }); };
/** k 0→1: figura A → explosión → figura B */
export const Metamorfosis: React.FC<{id: string; A: Pinta; B: Pinta; w: number; h: number; k: number; fuerza?: number; n?: number; tam?: number; op?: number; t: number}> = ({id, A, B, w, h, k, fuerza = 9, n = 9000, tam = 0.2, op = 1, t}) => {
  const {g, m} = uno('meta' + id, () => { const a = muestra(A, n, w, h, 1), b = muestra(B, n, w, h, 2), g = new THREE.BufferGeometry(), F = (f: (i: number) => number[]) => new THREE.Float32BufferAttribute(Array.from({length: n}, (_, i) => f(i)).flat(), 3);
    g.setAttribute('position', F((i) => [a[i].x, a[i].y, 0])); g.setAttribute('b', F((i) => [b[i].x, b[i].y, 0.05])); g.setAttribute('ca', F((i) => a[i].c)); g.setAttribute('cb', F((i) => b[i].c)); g.setAttribute('q', F((i) => [azar(i + 0.11), azar(i + 0.33), azar(i + 0.77)]));
    const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {k: {value: 0}, f: {value: 1}, s: {value: 1}, op: {value: 1}, t: {value: 0}}, vertexShader: `attribute vec3 b,ca,cb,q;uniform float k,f,s,t;varying vec3 c;varying float a;
      void main(){float d=clamp((k-q.x*.18)/.82,0.,1.); float ex=1.-pow(1.-clamp(d/.45,0.,1.),3.), vu=smoothstep(.38,1.,d); vu=vu*vu*(3.-2.*vu); float an=q.y*6.283,ph=q.z*2.-1.; vec3 o=vec3(cos(an)*sqrt(1.-ph*ph),sin(an)*sqrt(1.-ph*ph),ph+.5)*(.35+q.x)*f; o.x+=sin(t*3.+q.z*20.)*.5*ex; o.y-=ex*ex*1.6; vec3 p=mix(position+o*ex,b,vu); c=mix(mix(ca,vec3(1.,.62,.2)*1.7,ex*(1.-vu)),cb,vu); a=1.; vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=s*(1.+1.5*ex*(1.-vu)*q.z)*1500./-mv.z;}`, fragmentShader: 'uniform float op;varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(c*1.15*smoothstep(.5,.1,d)*op,1.);}'}); return {g, m}; });
  m.uniforms.k.value = k; m.uniforms.f.value = fuerza; m.uniforms.s.value = tam; m.uniforms.op.value = op; m.uniforms.t.value = t; return op < 0.01 ? null : <points geometry={g} material={m} frustumCulled={false} />;
};
/** fuegos artificiales deterministas */
export const Fuegos: React.FC<{t: number; L: [number, V, string, number][]}> = ({t, L}) => <>{L.map(([a, p, c, R], j) => { const u = t - a; if (u < 0 || u > 2.1) return null; const k = gs(u, 0, 1.5, 'expo.out'), op = (1 - r(u, 0.7, 1.4)) ** 1.5;
  const g = uno('fuego' + j, () => { const n = 420, P = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const z = azar(i + j * 9) * 2 - 1, an = azar(i + 0.5 + j) * 6.283, q = Math.sqrt(1 - z * z), v = 0.72 + azar(i + 0.2) * 0.28; for (const [o, e] of [[0, 1], [3, 0.8]]) { P[i * 6 + o] = Math.cos(an) * q * v * e; P[i * 6 + o + 1] = z * v * e; P[i * 6 + o + 2] = Math.sin(an) * q * v * e; } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); return g; });
  return <group key={j} position={[p[0], p[1] - u * u * 4, p[2]]}><lineSegments geometry={g} scale={R * k}><lineBasicMaterial color={new THREE.Color(c).multiplyScalar(4)} transparent opacity={op} blending={THREE.AdditiveBlending} depthWrite={false} /></lineSegments><Destello p={[0, 0, 0]} s={R * 2.4 * (1 - r(u, 0, 0.3)) + 2} color={c} op={1 - r(u, 0, 0.35)} i={2} /></group>; })}</>;
