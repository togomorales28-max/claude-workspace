// Estadio nocturno en yardas: x a lo ancho (±26.65), z a lo largo (±60). Todo modelado y pintado por código.
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {BufferGeometryUtils} from './geo';
import {azar, cl, type V} from '../lib';
import {Destello, lienzo, uno} from './base';

const PPY = 34, W = 62, LZ = 132; // textura del campo: píxeles por yarda y tamaño con bandas
const cancha = () => uno('cancha', () => lienzo(W * PPY, LZ * PPY, (g) => {
  const X = (x: number) => (x + W / 2) * PPY, Z = (z: number) => (z + LZ / 2) * PPY, CX = W * PPY / 2;
  g.fillStyle = '#1f5f28'; g.fillRect(0, 0, W * PPY, LZ * PPY);
  for (let y = -60; y < 60; y += 5) { g.fillStyle = (y / 5) % 2 ? '#1b5724' : '#256c2f'; g.fillRect(X(-26.65), Z(y), 53.3 * PPY, 5 * PPY); }
  // zonas de anotación
  for (const [s, c, c2, n] of [[1, '#c43a0a', '#0e0e10', 'BENGALS'], [-1, '#c43a0a', '#0e0e10', 'CINCINNATI']] as const) {
    g.fillStyle = c; g.fillRect(X(-26.65), Z(s > 0 ? 50 : -60), 53.3 * PPY, 10 * PPY);
    g.save(); g.translate(CX, Z(s * 55)); if (s > 0) g.rotate(Math.PI); g.scale(1, 1); g.font = `${7.6 * PPY}px Anton`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = `${1.5 * PPY}px`; g.lineWidth = 16; g.strokeStyle = '#f6efe2'; g.lineJoin = 'round'; g.strokeText(n, 0, 12); g.fillStyle = c2; g.fillText(n, 0, 12); g.restore();
  }
  g.fillStyle = '#ece8dc';
  g.fillRect(X(-28.65), Z(-62), 2 * PPY, 124 * PPY); g.fillRect(X(26.65), Z(-62), 2 * PPY, 124 * PPY); g.fillRect(X(-28.65), Z(-62), 57.3 * PPY, 2 * PPY); g.fillRect(X(-28.65), Z(60), 57.3 * PPY, 2 * PPY);
  for (let y = -50; y <= 50; y += 5) g.fillRect(X(-26.65), Z(y) - 3.4 * (Math.abs(y) === 50 ? 2 : 1), 53.3 * PPY, 6.8 * (Math.abs(y) === 50 ? 2 : 1));
  for (let y = -49; y < 50; y++) if (y % 5) for (const x of [-26.3, -3.4, 2.75, 25.65]) g.fillRect(X(x), Z(y) - 2.4, 0.65 * PPY, 4.8);
  for (let y = -40; y <= 40; y += 10) for (const s of [1, -1]) {
    g.save(); g.translate(X(s * 15.6), Z(y)); g.rotate(s > 0 ? -Math.PI / 2 : Math.PI / 2); g.font = `${3.6 * PPY}px Anton`; g.textBaseline = 'middle'; const n = String(50 - Math.abs(y)); g.textAlign = 'right'; g.fillText(n[0], -0.45 * PPY, 0); g.textAlign = 'left'; g.fillText(n[1], 0.45 * PPY, 0);
    if (y) { const d = (y < 0 ? 1 : -1) * (s > 0 ? 1 : -1); g.beginPath(); g.moveTo(d * 3.9 * PPY, 0); g.lineTo(d * 2.9 * PPY, -0.45 * PPY); g.lineTo(d * 2.9 * PPY, 0.45 * PPY); g.fill(); } g.restore();
  }
  // yardas 25: identidad del canal
  for (const s of [1, -1]) { g.save(); g.translate(CX, Z(s > 0 ? 25 : -38)); if (s > 0) g.rotate(Math.PI); g.scale(0.8, 0.8); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#0e0e10'; g.lineWidth = 22;
  g.font = `${4.1 * PPY}px Anton`; g.fillStyle = '#f6efe2'; g.strokeText('CURIOSIDADES', 0, -2.6 * PPY); g.fillText('CURIOSIDADES', 0, -2.6 * PPY); g.font = `${5.6 * PPY}px Anton`; g.fillStyle = '#ffd60a'; g.strokeText('NFL', 0, 2.9 * PPY); g.fillText('NFL', 0, 2.9 * PPY); g.restore(); }
  // desgaste: terrones y pintura gastada
  for (let i = 0; i < 5200; i++) { const x = azar(i) * W * PPY, y = azar(i + 0.37) * LZ * PPY, q = azar(i + 0.7); g.fillStyle = q > 0.5 ? `rgba(20,52,18,${0.1 + q * 0.16})` : `rgba(96,120,52,${0.05 + q * 0.16})`; g.beginPath(); g.ellipse(x, y, 4 + q * 20, 3 + q * 9, q * 6, 0, 7); g.fill(); }
}, false, 8));
const pasto = () => uno('pasto', () => lienzo(512, 512, (g) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512); g.lineWidth = 2;
  for (let i = 0; i < 15000; i++) { const x = azar(i) * 512, y = azar(i + 0.5) * 512, l = 7 + azar(i + 0.2) * 15, a = (azar(i + 0.8) - 0.5) * 1.5, c = 40 + azar(i + 0.9) * 190; g.strokeStyle = `rgba(${c},${c},${c},.5)`; for (const [ox, oy] of [[0, 0], [512, 0], [0, 512]]) { g.beginPath(); g.moveTo(x - ox, y - oy); g.lineTo(x - ox + Math.sin(a) * l, y - oy - Math.cos(a) * l); g.stroke(); } }
}, true, 8));
const matCampo = () => uno('matCampo', () => {
  const m = new THREE.MeshStandardMaterial({map: cancha(), roughness: 0.92, metalness: 0, envMapIntensity: 0.25}); const d = pasto(); d.colorSpace = THREE.NoColorSpace;
  m.onBeforeCompile = (s) => { s.uniforms.uD = {value: d}; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform sampler2D uD;').replace('#include <map_fragment>', `#include <map_fragment>
      float g1=texture2D(uD,vW.xz*.42).r,g2=texture2D(uD,vW.xz*.115+.3).r,g3=texture2D(uD,vW.xz*.021).r; float lejos=clamp(length(cameraPosition-vW)/38.,0.,1.);
      diffuseColor.rgb*=mix(.42+1.16*g1,1.,lejos*.75)*(.72+.56*g2)*(.66+.68*g3);`); };
  return m;
});

/** hojas de pasto reales para los planos a ras de campo */
export const Hojas: React.FC<{c: V; r?: number; n?: number; t: number}> = ({c, r: R = 5, n = 15000, t}) => {
  const {g, m} = uno(`hojas${n}:${R}`, () => {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.32, 0.55, 0, 0.32, 0.55, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
    const o = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const a = azar(i) * 6.283, q = Math.sqrt(azar(i + 0.4)) * R; o.set([Math.cos(a) * q, Math.sin(a) * q, azar(i + 0.6), azar(i + 0.8)], i * 4); } g.setAttribute('o', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({side: THREE.DoubleSide, uniforms: {t: {value: 0}, c: {value: new THREE.Vector3()}, map: {value: cancha()}, luz: {value: 1}}, vertexShader: `attribute vec4 o;uniform float t;uniform vec3 c;varying float h;varying vec2 vu;varying float q;
      void main(){h=position.y;q=o.w;vec2 w=mod(o.xy-c.xz+${R.toFixed(1)},${(2 * R).toFixed(1)})-${R.toFixed(1)}+c.xz; float a=o.z*6.283,H=.085+.075*o.w; vec3 p=vec3(w.x+cos(a)*position.x*.017,position.y*H,w.y+sin(a)*position.x*.017); float b=(.35+.5*o.z+.16*sin(t*2.3+w.x*1.7+w.y))*h*h*H; p.x+=sin(a)*b; p.z+=cos(a)*b; vu=vec2((w.x+${W / 2}.)/${W}.,1.-(w.y+${LZ / 2}.)/${LZ}.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform sampler2D map;uniform float luz;varying float h;varying vec2 vu;varying float q;void main(){vec3 s=texture2D(map,vu).rgb; gl_FragColor=vec4(s*(.25+1.75*h*h+.5*q*h)*luz*1.25,1.);}`}); return {g, m};
  });
  m.uniforms.t.value = t; m.uniforms.c.value.set(...c); m.uniforms.luz.value = LUZ.v; return <mesh geometry={g} material={m} frustumCulled={false} />;
};

/* ---- gradería ---- */
const anillo = (a: number, b: number, n = 128) => Array.from({length: n + 1}, (_, i) => { const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), q = 2 / 3.2; return [Math.sign(c) * Math.abs(c) ** q * a, Math.sign(s) * Math.abs(s) ** q * b]; });
const falda = (P: [number, number, number][], n = 128, repU = 20) => { // perfil [desplazamiento, altura, v]
  const pos: number[] = [], uv: number[] = [], idx: number[] = []; P.forEach(([d, y, v]) => anillo(36 + d, 69 + d, n).forEach(([x, z], i) => { pos.push(x, y, z); uv.push((i / n) * repU, v); }));
  for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const publico = () => uno('publico', () => lienzo(1024, 1024, (g) => {
  g.fillStyle = '#08080b'; g.fillRect(0, 0, 1024, 1024); const filas = 32, H = 1024 / filas;
  for (let f = 0; f < filas; f++) { g.fillStyle = f % 2 ? '#101015' : '#0b0b0f'; g.fillRect(0, f * H, 1024, H);
    for (let i = 0; i < 74; i++) { const k = f * 100 + i; if (azar(k) > 0.94 || i % 25 === 0) continue; const x = (i + 0.5 + (azar(k + 0.3) - 0.5) * 0.4) * (1024 / 74), y = f * H + 8 + azar(k + 0.1) * 5, q = azar(k + 0.6), c = q < 0.5 ? ['#f0561c', '#d84410', '#ff6c2e'][k % 3] : q < 0.72 ? '#1b1b20' : q < 0.84 ? '#e9e2d4' : q < 0.9 ? '#4b2aa0' : '#5c5c66';
      g.fillStyle = c; g.beginPath(); g.ellipse(x, y + 15, 7, 10, 0, 0, 7); g.fill(); g.fillStyle = ['#c99473', '#8a5a3c', '#e0b08f', '#5b3a28'][Math.floor(azar(k + 0.9) * 4)]; g.beginPath(); g.arc(x, y + 2, 4.3, 0, 7); g.fill(); if (azar(k + 0.45) > 0.8) { g.strokeStyle = c; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x - 6, y + 10); g.lineTo(x - 9, y - 6); g.moveTo(x + 6, y + 10); g.lineTo(x + 9, y - 6); g.stroke(); } } }
}, true, 4));
/** estado global de las luces del estadio: 1 encendido, 0 apagado */
export const LUZ = {v: 1, t: 0, flash: 1, rojo: 0};
const matPublico = () => uno('matPublico', () => new THREE.ShaderMaterial({side: THREE.DoubleSide, uniforms: {map: {value: publico()}, luz: {value: 1}, t: {value: 0}, flash: {value: 1}, rojo: {value: 0}},
  vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D map;uniform float luz,t,flash,rojo;varying vec2 u;varying vec3 w;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
   void main(){vec2 q=u; float s=sin(t*3.+u.x*9.)*.0015; vec3 c=texture2D(map,q+vec2(0.,s)).rgb; float caida=.5+.5*smoothstep(0.,1.,fract(u.y*.999)); c*=(.035+.4*luz)*caida; c=mix(vec3(dot(c,vec3(.33))),c,.82); c=mix(c,c*vec3(1.9,.35,.25),rojo);
   vec2 g=floor(q*vec2(74.,32.)),f=fract(q*vec2(74.,32.))-.5; float e=h(g+floor(t*5.)*.37); float p=step(1.-.0022*flash,e)*smoothstep(.5,.05,length(f)); float fijo=step(.9,h(g+7.))*(1.-luz)*smoothstep(.32,.05,length(f))*(.55+.45*sin(t*1.5+h(g)*6.)); c+=vec3(1.,.97,.9)*(p*7.+fijo*1.5*step(.5,flash)); gl_FragColor=vec4(c,1.);}`}));
const cinta = () => uno('cinta', () => { const t = lienzo(2048, 64, (g) => { g.fillStyle = '#0a0300'; g.fillRect(0, 0, 2048, 64); g.font = '50px Anton'; g.textBaseline = 'middle'; g.letterSpacing = '5px'; g.fillStyle = '#ff6a26'; g.fillText('31 DIC 2026', 30, 35); g.fillStyle = '#fff6e6'; g.fillText('CINCINNATI  vs  BALTIMORE', 420, 35); g.fillStyle = '#ffd60a'; g.fillText('CURIOSIDADES NFL', 1180, 35); g.fillStyle = '#9a78ff'; g.fillText('AÑO NUEVO 2027', 1660, 35); }, true, 4); return t; });
const torres: [number, number][] = [[-46, -60], [46, -60], [-56, 0], [56, 0], [-46, 60], [46, 60]];
const geoFijo = () => uno('geoEst', () => {
  const caja = (w: number, h: number, d: number, p: V, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateY(ry); g.translate(...p); return g.toNonIndexed(); };
  const G: THREE.BufferGeometry[] = [], L: THREE.BufferGeometry[] = [];
  anillo(36 + 31, 69 + 31, 72).forEach(([x, z], i) => { if (i < 72) G.push(caja(0.7, 30, 2.6, [x, 14, z], Math.atan2(x / 67, z / 100))); });
  torres.forEach(([x, z]) => { const a = Math.atan2(-x, -z), k = 1.1; G.push(caja(1.3, 44, 1.3, [x * k, 20, z * k])); G.push(caja(13, 7, 0.8, [x * k, 43, z * k], a)); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const g = new THREE.CircleGeometry(0.85, 12); g.translate((i - 2.5) * 2.05, (j - 1) * 2.15, 0.45); g.rotateY(a); g.translate(x * k, 43, z * k); L.push(g.toNonIndexed()); } });
  return {estr: BufferGeometryUtils.mergeGeometries(G.map((g) => { g.deleteAttribute('uv'); return g; })), lamp: BufferGeometryUtils.mergeGeometries(L)};
});
const haz = () => uno('haz', () => new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {k: {value: 1}}, vertexShader: 'varying float y;varying vec3 n,v;void main(){y=uv.y;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float k;varying float y;varying vec3 n,v;void main(){float a=pow(abs(dot(n,v)),2.2)*y*y*.085*k;gl_FragColor=vec4(vec3(1.,.95,.86)*a,1.);}'}));
const cielo = () => uno('cielo', () => new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;float h(vec3 q){return fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);}void main(){vec3 d=normalize(p);float y=max(d.y,0.);vec3 c=mix(vec3(.085,.035,.07),vec3(.006,.007,.018),smoothstep(0.,.42,y));c+=vec3(.16,.055,.02)*exp(-y*13.);vec3 g=floor(d*170.);float s=step(.9972,h(g))*smoothstep(.08,.3,y);c+=vec3(.9,.9,1.)*s*.7*h(g+3.);gl_FragColor=vec4(c,1.);}`}));
const ciudad = () => uno('ciudad', () => {
  const t = lienzo(256, 512, (g) => { g.fillStyle = '#07070c'; g.fillRect(0, 0, 256, 512); for (let i = 0; i < 16; i++) for (let j = 0; j < 40; j++) { const q = azar(i * 51 + j); if (q > 0.45) { g.fillStyle = q > 0.9 ? '#ffe2b0' : q > 0.7 ? '#b98445' : '#4a3a3a'; g.fillRect(i * 16 + 4, j * 12.8 + 4, 8, 6); } } }, true, 2);
  const G = Array.from({length: 88}, (_, i) => { const a = (i / 88) * Math.PI * 2 + azar(i) * 0.1, R = 205 + azar(i + 3) * 210, h = (14 + azar(i + 5) ** 2.4 * 78) * (Math.sin(a) > 0.55 ? 0.45 : 1), w = 14 + azar(i + 7) * 18, g = new THREE.BoxGeometry(w, h, w); g.translate(Math.cos(a) * R, h / 2 - 6, Math.sin(a) * R); return g; });
  return {g: BufferGeometryUtils.mergeGeometries(G), m: new THREE.MeshBasicMaterial({map: t})};
});
/** fachada: pasillos iluminados, gente a contraluz y columnas */
const fachada = () => uno('fachada', () => { const t = lienzo(1024, 1024, (g) => { g.fillStyle = '#100d14'; g.fillRect(0, 0, 1024, 1024);
  [[150, 150], [400, 150], [650, 150]].forEach(([y, h], f) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#ffb766'); q.addColorStop(0.35, '#c9662a'); q.addColorStop(1, '#4a1c10'); g.fillStyle = q; g.fillRect(0, y, 1024, h); for (let i = 0; i < 46; i++) { const x = azar(i + f * 60) * 1024, e = 0.8 + azar(i + 0.5 + f) * 0.35; g.fillStyle = 'rgba(14,7,6,.9)'; g.beginPath(); g.arc(x, y + h - 50 * e, 8 * e, 0, 7); g.fill(); g.fillRect(x - 10 * e, y + h - 41 * e, 20 * e, 41 * e); } g.fillStyle = '#2b2530'; g.fillRect(0, y + h, 1024, 16); g.fillStyle = '#fff0d0'; g.fillRect(0, y - 6, 1024, 5); });
  for (let i = 0; i < 8; i++) { g.fillStyle = '#1b1720'; g.fillRect(i * 128, 0, 26, 1024); g.fillStyle = 'rgba(255,90,24,.35)'; g.fillRect(i * 128 + 26, 0, 4, 1024); } const s = g.createLinearGradient(0, 820, 0, 1024); s.addColorStop(0, 'rgba(255,120,50,0)'); s.addColorStop(1, 'rgba(255,140,60,.55)'); g.fillStyle = s; g.fillRect(0, 820, 1024, 204); }, true, 8); return t; });
/** calles y autos vistos desde el aire, que se funden con la bruma del horizonte */
const suelo = () => uno('suelo', () => lienzo(2048, 2048, (g) => {
  g.fillStyle = '#060609'; g.fillRect(0, 0, 2048, 2048); const C = 1024, E = 2048 / 1360;
  for (let i = -24; i <= 24; i++) { for (const v of [0, 1]) { g.save(); g.translate(C, C); g.rotate(v * Math.PI / 2 + 0.12); g.fillStyle = '#0d0c11'; g.fillRect(i * 42 - 4, -1400, 8, 2800); for (let k = 0; k < 120; k++) { const q = azar(i * 131 + k + v * 999); g.fillStyle = q > 0.55 ? `rgba(255,190,110,${0.5 + q * 0.5})` : q > 0.3 ? 'rgba(255,60,40,.8)' : 'rgba(255,240,220,.9)'; g.fillRect(i * 42 + (q > 0.55 ? 6 : q > 0.3 ? 2 : -3), azar(k + i * 7 + v * 31) * 2800 - 1400, 2.4, q > 0.55 ? 2.4 : 4); } g.restore(); } }
  g.fillStyle = '#0c0b10'; g.beginPath(); g.ellipse(C, C, 118 * E, 150 * E, 0, 0, 7); g.fill();
  { const h = g.createRadialGradient(C, C, 60 * E, C, C, 175 * E); h.addColorStop(0, 'rgba(255,120,50,.75)'); h.addColorStop(0.5, 'rgba(200,80,36,.38)'); h.addColorStop(1, 'rgba(120,50,30,0)'); g.fillStyle = h; g.fillRect(0, 0, 2048, 2048); for (let i = 0; i < 2600; i++) { const a = azar(i + 0.13) * 6.283, q = 0.72 + azar(i + 0.77) * 0.5; g.fillStyle = ['#ff8a3a', '#fff0d0', '#6a3fd0', '#20151a'][i % 4]; g.fillRect(C + Math.cos(a) * 112 * E * q, C + Math.sin(a) * 138 * E * q, 1.6, 1.6); } }
  for (let i = 0; i < 900; i++) { const a = azar(i) * 6.283, q = 1.02 + azar(i + 0.5) * 0.5; g.fillStyle = ['#2b2b33', '#473024', '#5b5b66'][i % 3]; g.fillRect(C + Math.cos(a) * 112 * E * q, C + Math.sin(a) * 138 * E * q, 4, 2.4); }
  const q = g.createRadialGradient(C, C, 300, C, C, 1000); q.addColorStop(0, 'rgba(60,24,26,0)'); q.addColorStop(1, 'rgba(72,30,30,1)'); g.fillStyle = q; g.fillRect(0, 0, 2048, 2048);
}, false, 8));
const Postes: React.FC<{z: number}> = ({z}) => { const s = Math.sign(z), g = uno('postes', () => { const q = (a: V, b: V, R: number) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), c = new THREE.CylinderGeometry(R, R, d.length(), 14); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); c.translate(...A.add(B).multiplyScalar(0.5).toArray()); return c; }; return BufferGeometryUtils.mergeGeometries([q([0, 0, 2], [0, 2.3, 2], 0.18), q([0, 2.3, 2], [0, 3.33, 0], 0.16), q([-3.08, 3.33, 0], [3.08, 3.33, 0], 0.11), q([-3.08, 3.33, 0], [-3.08, 14, 0], 0.09), q([3.08, 3.33, 0], [3.08, 14, 0], 0.09)]); });
  return <mesh geometry={g} position={[0, 0, z]} rotation={[0, s > 0 ? 0 : Math.PI, 0]} castShadow><meshStandardMaterial color="#ffcf1c" metalness={0.5} roughness={0.35} emissive="#7a5200" emissiveIntensity={0.5} /></mesh>; };

/** luz: 0..1 · flash: destellos de celulares · haces: conos de luz visibles */
export const Estadio: React.FC<{t: number; luz?: number; flash?: number; haces?: number; rojo?: number; exterior?: boolean; lampOn?: (i: number) => number}> = ({t, luz = 1, flash = 1, haces = 1, rojo = 0, exterior}) => {
  LUZ.v = luz; const P = matPublico().uniforms; P.luz.value = luz; P.t.value = t; P.flash.value = flash; P.rojo.value = rojo; haz().uniforms.k.value = haces * luz; cinta().offset.x = t * 0.035; const F = geoFijo();
  const bowl = uno('bowl', () => ({a: falda([[0, 1.6, 0], [15, 10, 1]], 128, 26), b: falda([[16.5, 13.6, 0], [30, 25.5, 1]], 128, 30), c1: falda([[0, 0, 0], [0, 1.6, 1]], 128, 8), c2: falda([[15.6, 11, 0], [15.6, 13.4, 1]], 128, 9), tr: falda([[15, 10, 0], [18, 10, 0.5], [18, 13.6, 1]], 96), ext: falda([[31, -1, 0], [31, 27, 1], [30, 27, 1]], 96), bord: falda([[31.4, 27, 0], [31.4, 28.1, 1]], 96)}));
  return (<>
    <mesh scale={700} material={cielo()} renderOrder={-5}><sphereGeometry args={[1, 24, 16]} /></mesh>
    <mesh geometry={ciudad().g} material={ciudad().m} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} material={matCampo()} receiveShadow><planeGeometry args={[W, LZ]} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]}><planeGeometry args={[78, 142]} /><meshStandardMaterial color="#17301a" roughness={1} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]}><circleGeometry args={[680, 64]} /><meshBasicMaterial map={suelo()} /></mesh>
    <mesh geometry={bowl.a} material={matPublico()} /><mesh geometry={bowl.b} material={matPublico()} />
    <mesh geometry={bowl.c1}><meshStandardMaterial color="#1a1310" roughness={0.6} side={THREE.DoubleSide} /></mesh><mesh geometry={bowl.tr}><meshStandardMaterial color="#111116" side={THREE.DoubleSide} /></mesh>
    <mesh geometry={bowl.c2}><meshBasicMaterial map={cinta()} color={new THREE.Color(1, 1, 1).multiplyScalar(0.35 + 1.5 * cl(luz + 0.25))} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={bowl.ext}><meshBasicMaterial map={fachada()} color={new THREE.Color(1, 1, 1).multiplyScalar(0.25 + 1.15 * luz)} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={bowl.bord}><meshBasicMaterial color={new THREE.Color('#ff5a18').multiplyScalar(0.3 + 3 * luz)} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={F.estr}><meshStandardMaterial color="#3a3540" roughness={0.5} metalness={0.5} emissive="#ff5a18" emissiveIntensity={exterior ? 0.16 : 0.02} /></mesh>
    <mesh geometry={F.lamp}><meshBasicMaterial color={new THREE.Color('#fff4e2').multiplyScalar(0.05 + 9 * luz)} side={THREE.DoubleSide} /></mesh>
    {torres.map(([x, z], i) => <group key={i}><Destello p={[x * 1.085, 43, z * 1.085]} s={34} color="#ffe9c8" op={0.5 * luz} />
      {haces > 0.01 && luz > 0.02 ? <mesh material={haz()} position={[x * 1.09 * 0.66, 23, z * 1.09 * 0.66]} quaternion={uno(`hq${i}`, () => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x * 0.7, 42, z * 0.7).normalize()))}><cylinderGeometry args={[4, 15, 50, 28, 1, true]} /></mesh> : null}</group>)}
    <Postes z={60} /><Postes z={-60} />
    <hemisphereLight args={['#dfe6ff', '#1c3a18', 0.75 * luz + 0.05]} />
  </>);
};
/** el campo responde a cada fotograma aunque React no vuelva a montar */
export const Tic: React.FC = () => { useFrame(() => undefined); return null; };
