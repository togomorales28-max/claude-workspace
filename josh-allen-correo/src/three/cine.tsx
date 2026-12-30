// Cámara de cine: escena HDR -> profundidad de campo con bokeh -> bloom -> gradación, viñeta y grano.
import {useFrame, useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {continueRender, delayRender, staticFile} from 'remotion';

import {azar} from '../lib';
export type V = [number, number, number];
export const Q = 0.75; // la óptica trabaja a 810x1440 y se amplía; el texto va aparte a resolución completa
const W = Math.round(1080 * Q), H = Math.round(1920 * Q);

/* ---------- texturas ---------- */
const TEX = new Map<string, THREE.Texture>();
export const cargar = (n: string[]) => Promise.all(n.filter((x) => !TEX.has(x)).map(async (x) => {
  const t = await new THREE.TextureLoader().loadAsync(staticFile(`tex/${x}.jpg`)); t.colorSpace = /bump|rough/.test(x) ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 4;
  if (/hardwood/.test(x)) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); } TEX.set(x, t); }));
export const listas = (n: string[]) => n.every((x) => TEX.has(x));
export const tex = (n: string) => { const t = TEX.get(n); if (!t) throw new Error('falta textura ' + n); return t; };
export const esperar = (n: string[], ok: () => void) => { const h = delayRender('texturas ' + n.join()); cargar(n).then(() => { ok(); continueRender(h); }); };

/* ---------- óptica ---------- */
export type Optica = {foco?: number; ap?: number; expo?: number; desenfoque?: number; tinte?: string; sat?: number; bloom?: number; contraste?: number; frio?: number; destello?: number; colorDestello?: string; umbral?: number};
const vs = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const paso = (fs: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({vertexShader: vs, fragmentShader: 'precision highp float; varying vec2 v;\n' + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false});
const rt = (w: number, h: number, o: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o});
let K: ReturnType<typeof crear> | null = null;
const crear = () => {
  const dt = new THREE.DepthTexture(W, H); dt.type = THREE.UnsignedIntType;
  const A = rt(W, H, {depthBuffer: true, depthTexture: dt, samples: 4}), h1 = rt(W >> 1, H >> 1), h2 = rt(W >> 1, H >> 1), b1 = rt(W >> 3, H >> 3), b2 = rt(W >> 3, H >> 3), b3 = rt(W >> 5, H >> 5), b4 = rt(W >> 5, H >> 5);
  const n = (value: unknown): THREE.IUniform => ({value});
  const pre = paso(`uniform sampler2D c, d; uniform float cerca, lejos, foco, ap, extra; uniform vec2 px;
    float z(vec2 p){ float q = texture2D(d, p).x * 2. - 1.; return 2. * cerca * lejos / (lejos + cerca - q * (lejos - cerca)); }
    void main(){ float s = z(v); float k = clamp(ap * (s - foco) / max(s, .01), -1., 1.); vec3 q = vec3(0.); for (int i = 0; i < 4; i++) q += min(texture2D(c, v + px * vec2(float(i % 2) - .5, float(i / 2) - .5)).rgb, vec3(7.)); gl_FragColor = vec4(q * .25, sign(k + .0001) * max(abs(k), extra)); }`,
    {c: n(A.texture), d: n(dt), cerca: n(0.1), lejos: n(200), foco: n(5), ap: n(0), extra: n(0), px: n(new THREE.Vector2(1 / W, 1 / H))});
  const bok = paso(`uniform sampler2D c; uniform vec2 px; uniform float R;
    void main(){ vec4 o = texture2D(c, v); vec3 s = o.rgb; float w = 1.; float a = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * .7;
      for (int i = 1; i < 40; i++) { float r = sqrt(float(i) / 40.); a += 2.39996; vec2 q = v + vec2(cos(a), sin(a)) * r * R * px; vec4 m = texture2D(c, q); float k = m.a > o.a ? min(abs(m.a), abs(o.a) * 1.6 + .02) : abs(m.a); float g = smoothstep(r - .12, r + .04, k); s += m.rgb * g; w += g; }
      gl_FragColor = vec4(s / w, abs(o.a)); }`, {c: n(h1.texture), px: n(new THREE.Vector2(2 / W, 2 / H)), R: n(15)});
  const bri = paso(`uniform sampler2D c; uniform float um; uniform vec2 px; void main(){ vec3 s = vec3(0.); for (int i = 0; i < 16; i++) s += texture2D(c, v + px * (vec2(float(i % 4), float(i / 4)) - 1.5)).rgb; s /= 16.; float l = max(s.r, max(s.g, s.b)); gl_FragColor = vec4(s * smoothstep(um, um * 2.2, l), 1.); }`, {c: n(h2.texture), um: n(0.8), px: n(new THREE.Vector2(2 / W, 2 / H))});
  const gau = paso(`uniform sampler2D c; uniform vec2 dir; void main(){ vec3 s = texture2D(c, v).rgb * .16; float w = .16; for (int i = 1; i < 9; i++) { float g = exp(-float(i * i) / 24.) * .16; s += (texture2D(c, v + dir * float(i)).rgb + texture2D(c, v - dir * float(i)).rgb) * g; w += 2. * g; } gl_FragColor = vec4(s / w, 1.); }`, {c: n(null), dir: n(new THREE.Vector2())});
  const fin = paso(`uniform sampler2D c, d, b, g; uniform float expo, blo, sat, con, frio, t, des; uniform vec3 tin, cd;
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + t * 7.13) * 43758.5453); }
    void main(){ vec2 q = v - .5; vec4 s = texture2D(d, v); vec3 n0 = min(texture2D(c, v).rgb, vec3(7.)); float ca = dot(q, q) * .004; n0.r = texture2D(c, v + q * ca).r; n0.b = texture2D(c, v - q * ca).b;
      vec3 x = mix(n0, s.rgb, smoothstep(.06, .22, s.a)); x += (texture2D(b, v).rgb * .55 + texture2D(g, v).rgb * .9) * blo; x *= expo * tin; x += cd * des;
      x = aces(x * .85); float l = dot(x, vec3(.2126, .7152, .0722)); x = mix(vec3(l), x, sat); x = mix(x, x * x * (3. - 2. * x), con);
      x += frio * vec3(-.012, .004, .035) * (1. - l) * smoothstep(.0, .12, l + .03); x *= 1. - .62 * smoothstep(.32, .98, length(q * vec2(.95, 1.)) * 1.25);
      x = pow(max(x, 0.), vec3(1. / 2.2)); x += (h(floor(gl_FragCoord.xy / 1.4)) - .5) * .042 * (1. - .5 * l); gl_FragColor = vec4(x, 1.); }`,
    {c: n(A.texture), d: n(h2.texture), b: n(b1.texture), g: n(b3.texture), expo: n(1), blo: n(0.5), sat: n(1), con: n(0.3), frio: n(1), t: n(0), des: n(0), tin: n(new THREE.Color()), cd: n(new THREE.Color())});
  const esc = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); m.frustumCulled = false; esc.add(m); return {A, h1, h2, b1, b2, b3, b4, pre, bok, bri, gau, fin, esc, m, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), gl: null as unknown};
};
export const Cine: React.FC<Optica & {t: number}> = (o) => {
  useFrame(({gl, scene, camera}) => {
    if (!K || K.gl !== gl) { K = crear(); K.gl = gl; } const k = K, c = camera as THREE.PerspectiveCamera;
    const ir = (m: THREE.Material, a: THREE.WebGLRenderTarget | null) => { k.m.material = m; gl.setRenderTarget(a); gl.render(k.esc, k.cam); };
    gl.toneMapping = THREE.NoToneMapping; gl.setRenderTarget(k.A); gl.setClearColor('#000', 1); gl.clear(); gl.render(scene, camera);
    const u = k.pre.uniforms; u.cerca.value = c.near; u.lejos.value = c.far; u.foco.value = o.foco ?? 5; u.ap.value = o.ap ?? 0; u.extra.value = o.desenfoque ?? 0;
    ir(k.pre, k.h1); k.bok.uniforms.R.value = 15 + 20 * (o.desenfoque ?? 0); ir(k.bok, k.h2);
    k.bri.uniforms.c.value = k.h2.texture; k.bri.uniforms.um.value = o.umbral ?? 0.8; ir(k.bri, k.b1);
    const g = (a: THREE.WebGLRenderTarget, b: THREE.WebGLRenderTarget) => { k.gau.uniforms.c.value = a.texture; k.gau.uniforms.dir.value.set(1 / a.width, 0); ir(k.gau, b); k.gau.uniforms.c.value = b.texture; k.gau.uniforms.dir.value.set(0, 1 / a.height); ir(k.gau, a); };
    g(k.b1, k.b2); k.gau.uniforms.c.value = k.b1.texture; k.gau.uniforms.dir.value.set(1 / k.b1.width, 0); ir(k.gau, k.b3); g(k.b3, k.b4);
    const f = k.fin.uniforms; f.expo.value = o.expo ?? 1; f.blo.value = o.bloom ?? 0.5; f.sat.value = o.sat ?? 1; f.con.value = o.contraste ?? 0.3; f.frio.value = o.frio ?? 1; f.t.value = Math.floor(o.t * 24) % 97; f.tin.value.set(o.tinte ?? '#ffffff'); f.des.value = o.destello ?? 0; f.cd.value.set(o.colorDestello ?? '#ffffff');
    ir(k.fin, null);
  }, 1);
  return null;
};
export const Cam: React.FC<{p: V; m?: V; fov?: number; giro?: number; lejos?: number}> = ({p, m = [0, 0, 0], fov = 40, giro = 0, lejos = 200}) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  c.position.set(...p); c.up.set(Math.sin(giro), Math.cos(giro), 0); c.lookAt(...m); c.fov = fov; c.near = 0.08; c.far = lejos; c.updateProjectionMatrix(); return null;
};

/** Panorámica real proyectada sobre el terreno: al avanzar la cámara hay parallax. El centro del recorte mira hacia -z. */
const DOMO = new Map<string, THREE.BufferGeometry>();
const domo = (grados: number, alto: number) => {
  const id = grados + '_' + alto; if (DOMO.has(id)) return DOMO.get(id)!;
  const nx = 90, ny = 150, a0 = (55 * Math.PI) / 180, a1 = (-80 * Math.PI) / 180, R = 120, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    // más filas cerca del horizonte
    const q = j / ny, w = q < 0.4 ? 1 - (q / 0.4) : 0, el = q < 0.4 ? a0 * w : a1 * ((q - 0.4) / 0.6) ** 2.2, az = ((i / nx - 0.5) * grados * Math.PI) / 180;
    let x = Math.sin(az) * Math.cos(el) * R, y = Math.sin(el) * R, z = -Math.cos(az) * Math.cos(el) * R; if (y < -alto) { const k = -alto / y; x *= k; y *= k; z *= k; }
    pos.push(x, y, z); uv.push(i / nx, 1 - (a0 - el) / (a0 - a1));
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); DOMO.set(id, g); return g;
};
const PM = new Map<string, THREE.ShaderMaterial>();
/** alto = altura de la cámara original en metros; el origen queda en ese punto */
export const Pano: React.FC<{n: string; grados: number; alto?: number; luz?: number; cielo?: number; tinte?: string; sat?: number; noche?: number; niebla?: number; colorNiebla?: string; rot?: number; sol?: number}> = ({n, grados, alto = 1.6, luz = 1, cielo = 1, tinte = '#fff', sat = 1, noche = 0, niebla = 0, colorNiebla = '#9fb4d8', rot = 0, sol = 1}) => {
  if (!PM.has(n)) PM.set(n, new THREE.ShaderMaterial({side: THREE.DoubleSide, toneMapped: false, uniforms: {m: {value: null}, luz: {value: 1}, cielo: {value: 1}, tin: {value: new THREE.Color()}, sat: {value: 1}, noche: {value: 0}, nie: {value: 0}, cn: {value: new THREE.Color()}, sol: {value: 1}},
    vertexShader: 'varying vec2 u; varying vec3 w; varying float dis; void main(){ u = uv; w = position; vec4 q = modelViewMatrix * vec4(position, 1.); dis = length(q.xyz); gl_Position = projectionMatrix * q; }',
    fragmentShader: `varying vec2 u; varying vec3 w; varying float dis; uniform sampler2D m; uniform float luz, cielo, sat, noche, nie, sol; uniform vec3 tin, cn;
      void main(){ vec3 c = texture2D(m, u).rgb; float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, sat); c *= 1. + sol * 5. * smoothstep(.82, 1., l); float s = smoothstep(-.5, 3., w.y); c *= mix(luz, cielo, s) * tin; c = mix(c, vec3(l * l * .16, l * l * .22, l * l * .42), noche); c = mix(c, cn * luz, clamp(nie * (exp(-abs(w.y) * .09) * smoothstep(6., 90., dis)), 0., 1.)); gl_FragColor = vec4(c, 1.); }`}));
  const mt = PM.get(n)!, u = mt.uniforms; u.m.value = tex(n); u.luz.value = luz; u.cielo.value = cielo; u.tin.value.set(tinte); u.sat.value = sat; u.noche.value = noche; u.nie.value = niebla; u.cn.value.set(colorNiebla); u.sol.value = sol;
  return <mesh geometry={domo(grados, alto)} material={mt} rotation={[0, rot, 0]} frustumCulled={false} />;
};

/** Estudio oscuro para reflejos: tiras de luz sobre negro */
const ENV = new Map<string, THREE.Texture>(); let EGL: unknown = null;
export const Entorno: React.FC<{i?: number; tono?: 'frio' | 'trofeo' | 'oro' | 'alba' | 'estadio'}> = ({i = 1, tono = 'frio'}) => {
  const {gl, scene} = useThree(); if (EGL !== gl) { ENV.clear(); EGL = gl; }
  if (!ENV.has(tono)) {
    const e = new THREE.Scene(), C = {frio: ['#04060c', '#ffffff', '#5b8cff', '#dfe9ff'], trofeo: ['#5a3512', '#fff0cc', '#ffb45a', '#fff6e6'], oro: ['#080503', '#ffd89a', '#ff9d3c', '#fff1d6'], alba: ['#2a3350', '#ffb46b', '#7fa0e0', '#ffe2bd'], estadio: ['#03060d', '#eef4ff', '#8fb4ff', '#ffffff']}[tono]; e.background = new THREE.Color(C[0]);
    const caja = (p: V, w: number, h: number, c: string, k: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide})); m.position.set(...p); m.lookAt(0, 0, 0); e.add(m); };
    caja([0, 9, -2], 7, 1.6, C[1], 9); caja([-9, 2, -1], 1.1, 9, C[2], 9); caja([9, 2, -2], 0.9, 9, C[3], 9); caja([2, 5, 9], 5, 0.7, C[1], 2.5); if (tono === 'trofeo') { caja([-5, 1, 8], 3, 8, '#ffdca0', 3.2); caja([6, 4, 7], 1.2, 9, '#ffffff', 5); caja([0, -7, 3], 14, 5, '#080402', 1); } if (tono === 'estadio') for (let k = 0; k < 8; k++) caja([Math.cos(k * 0.785) * 9, 5, Math.sin(k * 0.785) * 9], 1.3, 0.7, C[1], 14);
    const pm = new THREE.PMREMGenerator(gl); ENV.set(tono, pm.fromScene(e, 0.015).texture); pm.dispose();
  }
  scene.environment = ENV.get(tono)!; scene.environmentIntensity = i; return null;
};

export const lienzo = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
let BR: THREE.Texture | null = null;
export const texBrillo = () => (BR ??= lienzo(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [a, b] of [[0, 1], [0.12, 0.6], [0.3, 0.22], [0.6, 0.05], [1, 0]]) q.addColorStop(a, `rgba(255,255,255,${b})`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
export const Destello: React.FC<{p: V; s: number; color?: string; op?: number; k?: number}> = ({p, s, color = '#fff', op = 1, k = 1}) => op < 0.003 ? null : <sprite position={p} scale={s}><spriteMaterial map={texBrillo()} color={new THREE.Color(color).multiplyScalar(k)} transparent opacity={op} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>;

/** Partículas en suspensión (polvo, nieve, lluvia) dentro de una caja que envuelve a la cámara */
export const Particulas: React.FC<{t: number; n?: number; caja?: V; c?: V; vel?: V; tam?: number; color?: string; op?: number; estira?: number; semilla?: number}> = ({t, n = 160, caja = [6, 5, 6], c = [0, 0, 0], vel = [0.05, 0.03, 0], tam = 0.02, color = '#fff', op = 0.6, estira = 1, semilla = 0}) => {
  const w = (x: number, L: number) => (((x % L) + L) % L) - L / 2;
  return <>{Array.from({length: n}, (_, i) => { const s = i + semilla, v = 0.6 + 0.8 * azar(s + 0.7); return <sprite key={i} position={[c[0] + w(azar(s) * caja[0] + vel[0] * t * v + 0.15 * Math.sin(t * 0.7 + s), caja[0]), c[1] + w(azar(s + 0.31) * caja[1] + vel[1] * t * v, caja[1]), c[2] + w(azar(s + 0.62) * caja[2] + vel[2] * t * v, caja[2])]} scale={[tam * v, tam * v * estira, 1]}><spriteMaterial map={texBrillo()} color={color} transparent opacity={op * (0.4 + 0.6 * azar(s + 0.9))} depthWrite={false} toneMapped={false} /></sprite>; })}</>;
};
