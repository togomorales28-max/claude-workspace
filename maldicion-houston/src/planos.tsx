import type {ReactNode} from 'react';
import {AMARILLO, ANTON, BC, G, LED, PLANOS, ROJO, TINTA, azar, back, cl, elas, inn, io, mix, out, r, tiembla, type IdPlano} from './lib';
import {Casco} from './three/Casco';
import {Balon, Cadena, Cam, Destello, Estadio, Humo, Luces, Nube, Piso, Sombra, Texto3D, Vela} from './three/Mundo';
import {Abs, Digitos, Fila, Matriz, Pop, Rotulo, Sello, Tablero, Tarjeta} from './ui';

export type Plano = {fondo?: string; env?: number; a3d?: (u: number, d: number, t: number) => ReactNode; dom?: (u: number, d: number, t: number) => ReactNode; detras?: (u: number, d: number, t: number) => ReactNode};
const F = {
  azul: 'radial-gradient(circle at 50% 42%, #1c4a7c 0%, #0a1b33 45%, #03060c 100%)',
  rojo: 'radial-gradient(circle at 50% 42%, #a3122a 0%, #3c0712 48%, #080204 100%)',
  verde: 'radial-gradient(circle at 50% 42%, #0f6b71 0%, #04292d 48%, #020709 100%)',
  brujo: 'radial-gradient(circle at 50% 45%, #3a1a6b 0%, #150a2e 45%, #040208 100%)',
  oro: 'radial-gradient(circle at 50% 42%, #c98a12 0%, #573405 48%, #0d0701 100%)',
  negro: 'radial-gradient(circle at 50% 42%, #2a313c 0%, #0d1016 50%, #030406 100%)',
};
const ini = Object.fromEntries(PLANOS.map((p) => [p.id, p.ini])) as Record<IdPlano, number>;
const Rayos: React.FC<{g: number; op?: number; c?: string}> = ({g, op = 0.16, c = '#fff'}) => <div style={{position: 'absolute', left: -700, top: -300, width: 2480, height: 2480, opacity: op, background: `repeating-conic-gradient(from ${g}deg, ${c} 0 8deg, transparent 8deg 24deg)`, maskImage: 'radial-gradient(circle, #000 5%, transparent 58%)', WebkitMaskImage: 'radial-gradient(circle, #000 5%, transparent 58%)'}} />;
const PARTIDOS = [['2002', '17', '35'], ['2006', '10', '24'], ['2010', '24', '34'], ['2014', '21', '31'], ['2018', '30', '32'], ['2022', '17', '29']];

export const P: Record<IdPlano, Plano> = {
  /* ESCENA 1 */
  gancho: {
    fondo: F.azul,
    a3d: (u, d, t) => (<>
      <Cam p={[mix(-1.4, 0.3, out(cl(u / d))), 0.35, mix(9.6, 7.6, out(cl(u / d)))]} m={[0, 0.15, 0]} />
      <Luces /><Piso /><Sombra p={[0, -1.1, 0]} />
      <Casco eq="HOU" rot={[0.05, -0.95 + u * 0.3, 0]} s={mix(0.7, 1, back(r(u, 0, 0.35)))} />
      {Array.from({length: 9}, (_, i) => { const a = (i / 9) * 6.283 + t * 0.7, k = back(r(u, 0.12 + i * 0.09, 0.3)); return <Texto3D key={i} s="?" p={[Math.cos(a) * 1.36, 0.25 + Math.sin(i * 2.4 + t * 1.6) * 0.25 + ((i % 3) - 1) * 1.05, Math.sin(a) * 1.5]} rot={[0, Math.sin(t * 2 + i) * 0.5, Math.sin(t * 3 + i) * 0.2]} e={k * (0.55 + 0.25 * (i % 2))} color={i % 3 ? AMARILLO : '#ff2338'} />; })}
    </>),
    dom: (u) => <Abs y={235}><Pop u={u} a={0.02} desde={0.8}><Rotulo t="¿CONTRA QUIÉN?" tam={140} color={AMARILLO} /></Pop></Abs>,
  },
  jamas: {
    fondo: F.rojo,
    detras: (u) => <Rayos g={u * 25} />,
    a3d: (u) => (<>
      <Cam p={[0, 0.1, mix(5.2, 6.6, out(r(u, 0, 0.35)))]} m={[0, 0.1, 0]} giro={0.05 * Math.sin(u * 3)} /><Luces b="#ff6a6a" />
      <Casco eq="HOU" p={[0, 0.35, 0]} rot={[0.06, 0.75 * Math.sin(u * 9.5) * (1 - r(u, 0.9, 0.7)), 0]} />
    </>),
    dom: (u) => <Abs y={1000}><Sello t="¡JAMÁS!" u={u - 0.1} tam={235} /></Abs>,
  },
  titulo: {
    fondo: F.brujo,
    a3d: (u, _d, t) => (<>
      <Cam p={[0, 0.6, mix(8.6, 7.7, u / 2)]} m={[0, -0.15, 0]} /><Luces a="#c9ffd9" b="#8a4dff" i={1 + 2.5 * (1 - r(u, 0.05, 0.25))} />
      <Humo t={t + 4} n={24} /><Casco eq="HOU" p={[0, 0.95 + 0.08 * Math.sin(t * 2), 0]} rot={[0.12, -0.5 + u * 0.35, 0.05]} s={0.95} />
    </>),
    dom: (u) => (<>
      <Abs y={890}><Pop u={u} a={0.05} desde={1.8}><Rotulo t="LA MALDICIÓN" tam={196} /></Pop></Abs>
      <Abs y={1090}><Pop u={u} a={0.28} desde={1.8}><Rotulo t="DE HOUSTON" tam={196} color={AMARILLO} /></Pop></Abs>
    </>),
  },
  ridiculo: {
    fondo: F.rojo,
    detras: (u) => <Rayos g={u * 40} op={0.3} c={AMARILLO} />,
    a3d: (u, _d, t) => { const n = G.nariz - ini.ridiculo, k = r(t, G.nariz - 0.16, 0.2); return (<>
      <Cam p={[0, 0.2, 6.3 - 0.6 * out(r(u, n, 0.3))]} m={[0, 0.05, 0]} giro={0.04 * tiembla(t, G.nariz, 0.6)} /><Luces />
      <Casco eq="HOU" p={[0, 0.2 + 0.12 * tiembla(t, G.nariz, 0.9, 18), 0]} rot={[0.05, 0.25 * Math.sin(u * 2.5), 0.09 * Math.sin(t * 7) * r(t, G.nariz, 0.2)]} nariz={k > 0 ? elas(r(t, G.nariz, 0.8)) || 0.02 : 0} />
      {t > G.nariz ? Array.from({length: 60}, (_, i) => { const q = t - G.nariz, a = azar(i) * 6.28, v = 1.5 + azar(i + 3) * 2.2; return <mesh key={i} position={[Math.cos(a) * v * q * 1.1, 0.4 + Math.sin(a) * v * q + 1.4 * q - 2.6 * q * q, 1 + azar(i + 8)]} rotation={[q * 9 * azar(i), q * 7, i]}><planeGeometry args={[0.09, 0.14]} /><meshBasicMaterial color={['#ffd60a', '#ff2338', '#39b6ff', '#39ff88', '#fff'][i % 5]} side={2} /></mesh>; }) : null}
    </>); },
    dom: (_u, _d, t) => <Abs y={245}>{t > G.nariz ? <Pop u={t - G.nariz} el><Rotulo t="¡QUÉ OSO!" tam={190} color={AMARILLO} giro={-5} /></Pop> : null}</Abs>,
  },
  /* ESCENA 2 */
  debut: {
    fondo: F.azul,
    a3d: (u) => (<><Cam p={[0, 0.3, 8]} m={[0, 0.2, 0]} /><Luces /><Piso y={-1.95} /><Casco eq="HOU" p={[0, -0.55, 0]} rot={[0.05, mix(-2.6, 0.45, out(r(u, 0, 2.2))), 0]} s={1.05} /></>),
    dom: (u, _d, t) => { const y = Math.round(mix(1960, 2002, out(cl((t - ini.debut) / (G.anio - ini.debut))))); return (<Abs y={230}><Tablero w={760} style={{transform: `perspective(1400px) rotateX(${mix(60, 0, back(r(u, 0, 0.4)))}deg)`}}><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}><Matriz t="DEBUT EN LA NFL" tam={72} color="#8fd0ff" paso={5} /><Digitos t={String(y)} h={240} color={t > G.anio && Math.sin((t - G.anio) * 30) < 0 && t < G.anio + 0.5 ? '#fff' : LED} /></div></Tablero></Abs>); },
  },
  seis: {
    fondo: F.negro,
    a3d: (u) => (<><Cam p={[0, 0.2, 10]} m={[0, 0, 0]} /><Luces /><Casco eq="HOU" p={[mix(-3.5, -0.85, out(r(u, 0, 0.35))), 1.95, 0]} rot={[0.05, 0.85, 0]} s={0.62} /><Casco eq="PHI" p={[mix(3.5, 0.85, out(r(u, 0, 0.35))), 1.95, 0]} rot={[0.05, -0.85, 0]} s={0.62} /></>),
    dom: (u) => (<Abs y={605}><Tablero w={880}>{PARTIDOS.map(([a, h, p], i) => { const k = r(u, 0.12 + i * 0.27, 0.16), x = u > 0.12 + i * 0.27; return (
      <div key={a} style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 112, borderBottom: i < 5 ? '2px solid rgba(255,255,255,.1)' : 'none', opacity: x ? 1 : 0.12, transform: `scaleY(${x ? mix(0.1, 1, out(k)) : 1})`}}>
        <Matriz t={a} tam={74} color="#8fd0ff" paso={5} /><div style={{display: 'flex', gap: 26, alignItems: 'center'}}><Matriz t="HOU" tam={50} paso={5} color="#ff5566" /><Digitos t={h} h={76} color="#ff4455" /><Digitos t="-" h={50} color="#777" /><Digitos t={p} h={76} color="#36e07a" /><Matriz t="PHI" tam={50} paso={5} color="#36e07a" /></div>
        <svg width="70" height="70" viewBox="0 0 70 70" style={{transform: `scale(${x ? mix(2.6, 1, out(k)) : 0})`}}><path d="M12 12 L58 58 M58 12 L12 58" stroke="#ff2338" strokeWidth="14" strokeLinecap="round" /></svg>
      </div>); })}</Tablero></Abs>),
  },
  cuantas: {
    fondo: F.azul,
    a3d: (u, _d, t) => { const q = t - G.silencio, mira = q > 0 ? 0.7 * Math.sin(cl(q / 1.1) * 6.283) : 0; return (<><Cam p={[0, 0.2, mix(8.2, 6.6, io(r(u, 0.6, 2)))]} m={[0, 0.25, 0]} /><Luces i={q > 0 ? 0.75 : 1} /><Casco eq="HOU" p={[0, -0.2, 0]} rot={[0.05, mira, q > 0 ? 0 : 0.28 * out(r(u, 0.1, 0.4))]} />
      {q < 0 ? [0, 1, 2].map((i) => <Texto3D key={i} s="?" e={0.95 * back(r(u, 0.1 + i * 0.22, 0.25))} p={[(i - 1) * 1.05, 1.75 + (i === 1 ? 0.2 : 0), 0]} rot={[0, Math.sin(t * 5 + i) * 0.4, (1 - i) * 0.14]} />) : null}</>); },
    dom: (_u, _d, t) => { const q = t - G.silencio; return q > 0 ? (<Abs y={330} style={{gap: 50}}>{[0, 1, 2].map((i) => <div key={i} style={{width: 70, height: 70, borderRadius: 40, background: '#fff', transform: `scale(${back(r(q, 0.12 + i * 0.27, 0.16))})`}} />)}</Abs>) : null; },
  },
  cero: {
    fondo: F.rojo,
    detras: (u) => <Rayos g={u * 14} op={0.2} />,
    a3d: (u, _d, t) => { const k = r(u, 0.02, 0.16), s = 0.12 * tiembla(u, 0.18, 0.5, 60); return (<><Cam p={[s, 0.2 + s, 8.2]} m={[s * 0.5, 0.1, 0]} /><Luces b="#ffb066" />
      <Texto3D s="0-6" e={1.72} p={[0, 0.55, mix(9, 0, inn(k))]} rot={[0.05, 0.3 * Math.sin(t * 1.4), 0]} color="#ffd60a" brillo={0.2 + 1.2 * (1 - r(u, 0.18, 0.4))} metal={0.75} />
      {Array.from({length: 14}, (_, i) => { const q = r(u, 0.18, 0.9), a = (i / 14) * 6.28; return <Destello key={i} p={[Math.cos(a) * (1.4 + out(q) * 1.8), -0.6 + Math.sin(a) * 0.4, 0.6]} s={1.6} color="#ffcf9a" op={q > 0 ? 0.35 * (1 - q) : 0} />; })}</>); },
    dom: (u) => <Abs y={1060}><Pop u={u} a={0.3}><Rotulo t="HOUSTON VS. EAGLES" tam={92} /></Pop></Abs>,
  },
  ninguna: {
    fondo: F.negro,
    a3d: (u, d) => (<><Cam p={[mix(2.4, 1.4, u / d), -0.7, 7.6]} m={[0, 0.4, 0]} giro={-0.1} /><Luces b="#ff3344" /><Texto3D s="0-6" e={1.4} p={[0, 0.7, 0]} rot={[0, 0.25, 0]} color="#ff2338" brillo={0.35} /></>),
    dom: (u) => <Abs y={960}><Tablero w={840}><div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}><Matriz t="VICTORIAS" tam={92} paso={6} color="#8fd0ff" /><Digitos t={u < 0.35 ? String(Math.floor(u * 40) % 10) : '0'} h={210} color="#ff3344" /></div></Tablero></Abs>,
  },
  accidente: {
    fondo: F.azul,
    a3d: (_u, _d, t) => { const g0 = ini.accidente, tr = G.tropiezo, c = r(t, tr, 0.42), x = mix(-3.4, 0.1, io(r(t, g0, tr - g0 + 0.2))), b = Math.abs(Math.sin(r(t, tr + 0.4, 0.5) * Math.PI)) * 0.35; return (<>
      <Cam p={[0, 0.5, 8]} m={[0, 0.05, 0]} giro={0.03 * tiembla(t, tr + 0.4, 0.4)} /><Luces /><Piso y={-1.1} /><Sombra p={[x, -1.08, 0]} />
      <Balon p={[mix(0.7, 2.6, out(r(t, tr, 0.7))), -0.75, 0.5]} rot={[0, 0, Math.PI / 2 - 6 * out(r(t, tr, 0.9))]} s={0.5} />
      <Casco eq="HOU" p={[x, Math.sin(c * Math.PI) * 0.75 + b - 0.05 * c, 0]} rot={[0.05, 1.05, -Math.PI * inn(c) - Math.PI * 0 * c]} s={0.95} />
      {c >= 1 ? [0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * 6.28 + t * 4; return <Destello key={i} p={[x + Math.cos(a) * 1.25, 1.15 + Math.sin(a) * 0.2, Math.sin(a)]} s={0.6} color="#ffe35a" />; }) : null}</>); },
    dom: (_u, _d, t) => <Abs y={255}>{t > G.tropiezo + 0.35 ? <Pop u={t - G.tropiezo - 0.35} el><Rotulo t="¡PUM!" tam={230} color={AMARILLO} giro={-7} /></Pop> : null}</Abs>,
  },
  /* ESCENA 3 */
  casi: {
    fondo: F.verde,
    a3d: (u) => (<><Cam p={[0, 0.2, 8.6]} m={[0, 0, 0]} /><Luces /><Casco eq="HOU" p={[-0.95, -0.95, 0]} rot={[0.05, 0.75 + 0.1 * Math.sin(u * 3), 0]} s={0.78} /><Casco eq="PHI" p={[0.95, -0.95, -0.2]} rot={[0.05, -0.75, 0]} s={0.78} /></>),
    dom: (u, _d, t) => { const a = u < 0.18 ? 2026 : u < 0.36 ? 2024 : u < 0.54 ? 2021 : 2018, k = (u % 0.18) / 0.18; return (<>
      <Abs y={230}><div style={{width: 640, background: '#f7f5ee', borderRadius: 30, overflow: 'hidden', boxShadow: '0 40px 90px rgba(0,0,0,.6)', textAlign: 'center', transform: `rotate(-3deg) perspective(1200px) rotateX(${u < 0.54 ? -26 * Math.sin(k * 3.14) : 0}deg)`}}><div style={{background: ROJO, color: '#fff', fontFamily: ANTON, fontSize: 78, lineHeight: 1.45}}>23 DE DICIEMBRE</div><div style={{fontFamily: ANTON, fontSize: 290, lineHeight: 1.2, color: TINTA}}>{a}</div></div></Abs>
      <Abs y={690} x={300}>{t > G.nada ? <Sello t="CASI" u={t - G.nada} tam={170} giro={11} /> : null}</Abs></>); },
  },
  marcador: {
    env: 0.5,
    a3d: (u, d) => (<><Cam p={[mix(-6, -2, u / d), 4, 48]} m={[0, 10, 0]} fov={46} /><Luces i={0.8} /><Estadio /></>),
    dom: (u, d) => (<Abs y={300}><Tablero w={900} style={{transform: `perspective(1600px) rotateY(${mix(-24, -4, out(r(u, 0, 0.7)))}deg) rotateX(4deg) scale(${mix(0.85, 1, out(r(u, 0, 0.4)))})`}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18}}><Matriz t="4.º CUARTO" tam={70} paso={5} color="#8fd0ff" /><Digitos t={`0:0${Math.max(1, 5 - Math.floor((u / d) * 5))}`} h={110} color="#ff4455" /></div>
      <Fila eq="TEXANS" n="30" color={ROJO} brillo={0.05 + 0.05 * Math.sin(u * 12)} /><Fila eq="EAGLES" n="29" color="#00a3ad" /></Tablero></Abs>),
  },
  gol: {
    env: 0.5,
    a3d: (_u, _d, t) => { const a = G.chut, v = ini.final - a + 0.15, k = r(t, a, v), z = mix(25, -3, k), y = 0.45 + 17 * k - 9.5 * k * k, x = 0.9 * Math.sin(k * 2.2); return (<>
      <Cam p={[mix(1.1, 0.6, k), mix(1.3, 4.2, out(k)), mix(31, 17, io(k))]} m={[x * 0.5, mix(2.4, 7.2, out(k)), 0]} fov={48} giro={0.03 * tiembla(t, a, 0.3, 50)} /><Luces /><Estadio />
      <Balon p={[x, y, z]} rot={[-0.3 - 15 * (t > a ? t - a : 0), 0, 0.1]} s={mix(0.42, 0.62, k)} />
      {t > a ? <Destello p={[0, 0.4, 25]} s={4 * r(t, a, 0.3)} op={1 - r(t, a, 0.3)} /> : null}</>); },
    dom: (u, _d, t) => (<>
      <Abs y={225} style={{justifyContent: 'flex-start'}}><div style={{transform: `translateX(${mix(-900, 0, out(r(u, 0.15, 0.35)))}px)`, display: 'flex', alignItems: 'stretch', boxShadow: '0 20px 50px rgba(0,0,0,.5)'}}><div style={{background: '#004C54', color: '#fff', fontFamily: ANTON, fontSize: 130, lineHeight: 1.3, padding: '0 34px 0 70px'}}>4</div><div style={{background: '#fff', padding: '8px 44px 8px 30px'}}><div style={{fontFamily: ANTON, fontSize: 92, lineHeight: 1.15, color: TINTA}}>JAKE ELLIOTT</div><div style={{fontFamily: BC, fontWeight: 800, fontSize: 44, lineHeight: 1, color: '#00757f'}}>PATEADOR · EAGLES</div></div></div></Abs>
      <Abs y={1120}>{t > G.yardas - 0.05 ? <Pop u={t - G.yardas + 0.05}><Tablero w={620}><div style={{display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 28}}><Digitos t="35" h={130} /><Matriz t="YARDAS" tam={96} paso={6} /></div></Tablero></Pop> : null}</Abs></>),
  },
  final: {
    env: 0.5,
    a3d: (u) => (<><Cam p={[mix(3, 1, u / 3), 3.5, 40]} m={[0, 11, 0]} fov={46} /><Luces i={0.8} /><Estadio />{u > 0.2 ? Array.from({length: 40}, (_, i) => <Destello key={i} p={[(azar(i) - 0.5) * 70, 8 + azar(i + 2) * 12, -24]} s={5} op={Math.sin(u * 9 + i * 2.1) > 0.9 ? 1 : 0} />) : null}</>),
    dom: (u, _d, t) => { const f = t > G.cero_reloj - 0.12, k = t - G.cero_reloj + 0.12, par = Math.sin(t * 22) > 0; return (<Abs y={270}><Tablero w={920} style={{transform: `perspective(1600px) rotateX(3deg) translate(${f ? 14 * tiembla(k, 0, 0.5, 60) : 0}px, 0) scale(${f ? mix(1.12, 1, out(r(k, 0, 0.3))) : 1})`}} borde={f ? '#d9a514' : undefined}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, minHeight: 130}}>{f ? <Matriz t="MARCADOR FINAL" tam={92} paso={6} color={LED} style={{margin: '0 auto'}} /> : <><Matriz t="4.º CUARTO" tam={70} paso={5} color="#8fd0ff" /><Digitos t="0:00" h={110} color="#ff2338" op={par ? 1 : 0.25} /></>}</div>
      <Fila eq="EAGLES" n={f ? '32' : '29'} color="#00a3ad" h={215} brillo={f ? 0.1 + 0.08 * Math.sin(k * 16) * (1 - r(k, 0, 1)) : 0} /><Fila eq="TEXANS" n="30" color={ROJO} h={215} /></Tablero></Abs>); },
  },
  historia: {
    fondo: F.oro,
    detras: (u) => <Rayos g={u * 16} op={0.3} c="#ffe9a3" />,
    a3d: (u, d, t) => (<><Cam p={[0, 0.2, mix(8.2, 7, u / d)]} m={[0, 0.1, 0]} /><Luces a="#fff0c0" b="#ffc34d" /><Casco eq="HOU" p={[0, -0.35 + 0.06 * Math.sin(t * 5), 0]} rot={[-0.1, 0.3 * Math.sin(t * 2), 0]} />
      <mesh position={[0, 1.12 + 0.06 * Math.sin(t * 5), 0]} rotation={[1.35, 0, 0]}><torusGeometry args={[0.62, 0.05, 14, 60]} /><meshBasicMaterial color="#ffe884" /></mesh>
      {Array.from({length: 14}, (_, i) => <Destello key={i} p={[(azar(i) - 0.5) * 4, ((azar(i + 4) * 5 + t * 0.6) % 5) - 2.2, 0.5]} s={0.35 + 0.3 * Math.sin(t * 6 + i)} color="#fff2b0" op={0.8} />)}</>),
    dom: (u, d, t) => (<><Abs y={225}><Tablero w={620}><div style={{display: 'flex', justifyContent: 'center'}}><Digitos t={`0:0${Math.max(1, 3 - Math.floor((u / d) * 3))}`} h={200} color="#ff4455" /></div></Tablero></Abs>
      <Abs y={1130}>{t > G.hist - 0.05 ? <Pop u={t - G.hist + 0.05}><Rotulo t="¡HISTORIA!" tam={170} color={AMARILLO} giro={-3} /></Pop> : null}</Abs></>),
  },
  patada: {
    fondo: F.azul,
    a3d: (_u, _d, t) => { const g = G.golpe, k = r(t, g - 0.42, 0.42), q = Math.max(0, t - g); return (<><Cam p={[0, 0.2, 8.2]} m={[0, 0, 0]} giro={0.07 * tiembla(t, g, 0.5, 45)} /><Luces /><Piso y={-1.5} />
      <Casco eq="HOU" p={[-1.1 * out(cl(q / 0.5)), -0.3 + 0.9 * q - 1.5 * q * q, 0]} rot={[0.05, 0.75, q * 4.2]} />
      {t > g - 0.42 ? <Balon p={q > 0 ? [0.8 + 2.5 * q, 0.1 + 3 * q - 3 * q * q, 0.8] : [mix(4.2, 0.95, k), mix(1.6, 0, k), 0.6]} rot={[0, 0, t * 16]} s={0.62} /> : null}
      {q > 0 ? <Destello p={[0.7, 0, 1.2]} s={5 * r(q, 0, 0.18)} op={1 - r(q, 0.02, 0.28)} color="#ffe35a" /> : null}</>); },
    dom: (_u, _d, t) => (<><Abs y={250}>{t > G.senor - 0.05 && t < G.golpe ? <Pop u={t - G.senor + 0.05}><Rotulo t="UN SEÑOR X" tam={150} /></Pop> : null}</Abs><Abs y={240} x={60}>{t > G.golpe ? <Pop u={t - G.golpe} el><Rotulo t="¡PÁCATELAS!" tam={190} color={AMARILLO} giro={-6} /></Pop> : null}</Abs></>),
  },
  ruina: {
    fondo: 'radial-gradient(circle at 50% 40%, #59636f 0%, #262c35 50%, #0a0c10 100%)',
    a3d: (u, d) => (<><Cam p={[0, 0.6, mix(7, 8.4, u / d)]} m={[0, 0.1, 0]} /><Luces i={0.55} b="#9fb4cc" /><Sombra p={[0, -1.12, 0]} s={3.6} /><Casco eq="HOU" p={[0, -0.45, 0]} rot={[0.5, -0.55, 0.32]} />
      {Array.from({length: 22}, (_, i) => <Nube key={i} p={[(azar(i) - 0.5) * 3.1, 2.25 + (azar(i + 5) - 0.5) * 0.65, azar(i + 9) - 0.5]} s={1.5 + azar(i + 2) * 0.9} g={azar(i) * 6} />)}
      {Array.from({length: 70}, (_, i) => <mesh key={i} position={[(azar(i) - 0.5) * 2.8, 1.8 - ((azar(i + 9) * 3 + u * 6) % 3), (azar(i + 4) - 0.3) * 1.6]}><boxGeometry args={[0.014, 0.24, 0.014]} /><meshBasicMaterial color="#b9d6f2" transparent opacity={0.65} /></mesh>)}</>),
    dom: (_u, _d, t) => <Abs y={1090}>{t > G.existencia ? <Pop u={t - G.existencia} desde={1.7}><Rotulo t="F" tam={250} color="#dfe6ee" /></Pop> : null}</Abs>,
  },
  /* ESCENA 4 */
  oro: {
    fondo: F.oro,
    detras: (u) => <Rayos g={u * 22} op={0.42} c="#ffe9a3" />,
    a3d: (u, _d, t) => (<><Cam p={[0, mix(-1.2, 0.2, out(r(u, 0, 0.8))), mix(9, 7.3, out(r(u, 0, 1)))]} m={[0, 0.1, 0]} /><Luces a="#ffe9a8" b="#ffc34d" i={1.3} /><Casco eq="HOU" p={[0, mix(-3, 0.15, back(r(u, 0, 0.5))), 0]} rot={[0.02, -1.4 + u * 1.1, 0]} />
      {Array.from({length: 26}, (_, i) => <Destello key={i} p={[(azar(i) - 0.5) * 5, ((azar(i + 4) * 6 + t * 0.9) % 6) - 2.8, azar(i + 6)]} s={0.3 + 0.35 * Math.abs(Math.sin(t * 5 + i))} color="#fff2b0" />)}</>),
    dom: (_u, _d, t) => (<><Abs y={235}><Rotulo t="HOY" tam={210} /></Abs><Abs y={1040}>{t > G.oro - 0.05 ? <Pop u={t - G.oro + 0.05} el><Rotulo t="DE ORO" tam={230} color={AMARILLO} /></Pop> : null}</Abs></>),
  },
  recphi: {
    fondo: F.verde,
    a3d: (u) => (<><Cam p={[0, 0.2, 8.4]} m={[0, 0, 0]} /><Luces b="#7ff0ff" /><Casco eq="PHI" p={[mix(4, 0, out(r(u, 0, 0.4))), 0.95, 0]} rot={[0.05, -1 + u * 0.35, 0]} s={1.05} /></>),
    dom: (u) => <Record u={u} eq="PHILADELPHIA" g="4" p="10" />,
  },
  rechou: {
    fondo: F.azul,
    a3d: (u) => (<><Cam p={[0, 0.2, 8.4]} m={[0, 0, 0]} /><Luces b="#ff6a7a" /><Casco eq="HOU" p={[mix(-4, 0, out(r(u, 0, 0.4))), 0.95, 0]} rot={[0.05, 1 - u * 0.35, 0]} s={1.05} /></>),
    dom: (u) => <Record u={u} eq="HOUSTON" g="5" p="9" />,
  },
  mckee: {
    fondo: F.verde,
    detras: (u) => <Rayos g={u * 14} op={0.14} />,
    dom: (u, _d, t) => (<Abs y={270}><div style={{transform: `perspective(1700px) rotateY(${mix(-190, 0, out(r(u, 0, 0.75))) + 9 * Math.sin(t * 1.6)}deg) rotateZ(${mix(-14, -2, out(r(u, 0, 0.75)))}deg) scale(${mix(0.5, 1, back(r(u, 0, 0.6))) + 0.1 * back(r(t, G.titular, 0.25))})`}}>
      <Tarjeta nombre={['TANNER', 'McKEE']} num="16" pos="QB" estado={t > G.titular ? 'TITULAR HOY' : 'QUARTERBACK'} color={AMARILLO}><Brillo t={t} /></Tarjeta></div></Abs>),
  },
  barkley: {
    fondo: F.rojo,
    dom: (u, _d, t) => { const g = r(t, G.sello, 0.25), s = 16 * tiembla(t, G.sello + 0.1, 0.4, 60); return (<Abs y={270}><div style={{transform: `translate(${mix(1100, 0, out(r(u, 0, 0.4))) + s}px, ${s}px) rotateZ(${mix(18, 3, out(r(u, 0, 0.5)))}deg)`}}>
      <Tarjeta nombre={['SAQUON', 'BARKLEY']} num="26" pos="RB" estado="LESIONADO" color="#ff4455" gris={g}>{t > G.sello ? <div style={{position: 'absolute', left: -60, right: -60, top: 330, display: 'flex', justifyContent: 'center'}}><Sello t="FUERA" u={t - G.sello} tam={230} giro={-14} /></div> : null}</Tarjeta></div></Abs>); },
  },
  /* ESCENA 5 */
  humo: {
    fondo: F.brujo,
    a3d: (u, d, t) => (<><Cam p={[mix(-1.2, 0.8, u / d), 0.4, mix(8.6, 7, u / d)]} m={[0, 0.15, 0]} /><Luces a="#b8ffd0" b="#9a5bff" i={0.9} /><Piso y={-1.5} color="#58ff8c" op={0.55} /><Humo t={t} n={34} op={0.75} /><Casco eq="HOU" p={[0, 0.3 + 0.12 * Math.sin(t * 2.2), 0]} rot={[0.1, 0.55 * Math.sin(t * 0.9), 0.07 * Math.sin(t * 1.7)]} s={1.08} /></>),
    dom: (u) => <Abs y={245}><Pop u={u} a={0.35}><Rotulo t="SI PIERDEN HOY…" tam={130} /></Pop></Abs>,
  },
  brujeria: {
    fondo: F.brujo,
    a3d: (u, _d, t) => (<><Cam p={[Math.sin(u * 0.5 - 0.5) * 6.4, 3.2, Math.cos(u * 0.5 - 0.5) * 7.6]} m={[0, 0.1, 0]} /><Luces a="#ffb070" b="#9a5bff" i={0.8} /><Piso y={-1.62} color="#c42bff" op={0.75} s={8} />
      {[1.95, 1.72].map((R) => <mesh key={R} position={[0, -1.6, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[R - 0.035, R, 80]} /><meshBasicMaterial color="#e87bff" /></mesh>)}
      {[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * 6.283 + t * 0.5, b = a + (2 / 5) * 6.283, A = [Math.cos(a) * 1.72, Math.sin(a) * 1.72], B = [Math.cos(b) * 1.72, Math.sin(b) * 1.72], L = Math.hypot(B[0] - A[0], B[1] - A[1]); return <mesh key={i} position={[(A[0] + B[0]) / 2, -1.59, (A[1] + B[1]) / 2]} rotation={[0, -Math.atan2(B[1] - A[1], B[0] - A[0]), 0]}><boxGeometry args={[L, 0.01, 0.035]} /><meshBasicMaterial color="#e87bff" /></mesh>; })}
      {[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * 6.283 + t * 0.5; return <Vela key={i} n={i} t={t} p={[Math.cos(a) * 1.95, -1.6, Math.sin(a) * 1.95]} />; })}
      <Humo t={t} n={18} op={0.5} radio={1.8} /><Casco eq="HOU" p={[0, 0.35 + 0.1 * Math.sin(t * 3), 0]} rot={[0.1, t * 1.9, 0.08]} s={0.98} /></>),
    dom: (_u, _d, t) => <Abs y={235}>{t > G.bruj - 0.05 ? <Pop u={t - G.bruj + 0.05} desde={1.7}><Rotulo t="¿BRUJERÍA?" tam={180} color="#b8ff5a" giro={3 * Math.sin(t * 9)} /></Pop> : null}</Abs>,
  },
  filadelfia: {
    fondo: 'radial-gradient(circle at 50% 40%, #1c7a45 0%, #062417 48%, #010503 100%)',
    a3d: (u, d, t) => { const on = out(r(u, 0.15, 0.25)) * (0.85 + 0.15 * Math.sin(t * 23)); return (<><Cam p={[0, -0.45, mix(6.6, 5.2, io(u / d))]} m={[0, 0.15, 0]} /><Luces a="#8affb0" b="#4dff8a" i={0.7 + (u > 0.6 && u < 0.7 ? 4 : 0)} /><Humo t={t} n={24} colores={['#4dff8a', '#0c4a2a']} op={0.4} /><Casco eq="PHI" p={[0, 0.25 + 0.05 * Math.abs(Math.sin(t * 11)) * r(u, 0.7, 0.2), 0]} rot={[0.16, 0.12 * Math.sin(t * 1.5), 0]} s={1.05} ojos="#7dff4a" ojosI={on * 2} />
      {[1, -1].map((k) => <Destello key={k} p={[0.27 * k, 0.06, 1.5]} s={1.1} color="#7dff4a" op={0.7 * on} />)}</>); },
  },
  /* ESCENA 6 */
  septimo: {
    fondo: F.negro,
    a3d: (u) => (<><Cam p={[0, 0.2, 9]} m={[0, 0, 0]} /><Luces /><Casco eq="HOU" p={[0, -0.75, 0]} rot={[0.05, -0.6 + u * 0.5, 0]} s={0.92} /></>),
    dom: (u, _d, t) => (<Abs y={270}><Tablero w={920}><div style={{display: 'flex', justifyContent: 'center', marginBottom: 20}}><Matriz t="INTENTO N.º 7" tam={104} paso={6} color="#8fd0ff" /></div><div style={{display: 'flex', justifyContent: 'space-between'}}>{Array.from({length: 7}, (_, i) => (<div key={i} style={{width: 108, height: 150, borderRadius: 14, border: `4px solid ${i < 6 ? '#5a1720' : LED}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: i === 6 && u > 0.7 ? `0 0 ${30 + 20 * Math.sin(t * 12)}px ${LED}` : 'none'}}>
      {i < 6 ? <svg width="80" height="80" viewBox="0 0 70 70" style={{transform: `scale(${u > i * 0.09 ? mix(2, 1, out(r(u, i * 0.09, 0.12))) : 0})`}}><path d="M12 12 L58 58 M58 12 L12 58" stroke="#ff2338" strokeWidth="13" strokeLinecap="round" /></svg> : <div style={{fontFamily: ANTON, fontSize: 120, lineHeight: 1.1, color: LED, transform: `scale(${u > 0.65 ? elas(r(u, 0.65, 0.8)) : 0})`}}>?</div>}</div>))}</div></Tablero></Abs>),
  },
  romper: {
    fondo: F.azul,
    a3d: (u, _d, t) => { const c = G.cadena + 0.1, q = Math.max(0, t - c), s = q > 0 ? 0 : 0.03 * Math.sin(t * 55) * r(u, 0.5, 1); return (<><Cam p={[0, 0.3, 8 - 0.7 * out(cl(q / 0.3))]} m={[0, 0.1, 0]} giro={0.05 * tiembla(t, c, 0.5, 45)} /><Luces i={1 + 2 * (q > 0 ? 1 - r(q, 0, 0.3) : 0)} /><Piso y={-1.6} />
      <Casco eq="HOU" p={[s, 0.1, 0]} rot={[0.05, 0.5 * Math.sin(u * 1.6) + s * 3, 0]} s={1.02 + 0.12 * tiembla(t, c, 0.6, 20)} /><Cadena k={q * 2.2} giro={u * 0.5} y={0.05} /><Cadena k={q * 2} giro={-u * 0.4} incl={-0.38} y={-0.05} R={1.58} /></>); },
    dom: (_u, _d, t) => <Abs y={235}>{t > G.cadena + 0.1 ? <Pop u={t - G.cadena - 0.1} el><Rotulo t="¿SE ROMPE?" tam={180} color={AMARILLO} /></Pop> : null}</Abs>,
  },
  renta: {
    fondo: F.verde,
    a3d: (u, _d, t) => (<><Cam p={[0, 0.2, 9]} m={[0, 0, 0]} /><Luces /><Casco eq="PHI" p={[0.72, mix(4.5, 1.85, back(r(u, 0, 0.45))), 0]} rot={[0.2, -0.45 + 0.1 * Math.sin(t * 6), -0.1]} s={0.82} /></>),
    dom: (u, _d, t) => { const k = out(r(u, 0.15, 1.1)); return (<Abs y={640} x={130} style={{justifyContent: 'flex-start'}}><div style={{width: 720, transform: 'rotate(-3deg)'}}><div style={{height: 26, background: '#0a0d12', borderRadius: 14, boxShadow: '0 6px 20px #000'}} /><div style={{height: 640 * k, overflow: 'hidden', margin: '-10px 24px 0', position: 'relative'}}><div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: 640, background: '#fbf8ef', padding: '40px 40px', fontFamily: BC, fontWeight: 800, color: TINTA, clipPath: 'polygon(0 0,100% 0,100% 97%,95% 100%,90% 97%,85% 100%,80% 97%,75% 100%,70% 97%,65% 100%,60% 97%,55% 100%,50% 97%,45% 100%,40% 97%,35% 100%,30% 97%,25% 100%,20% 97%,15% 100%,10% 97%,5% 100%,0 97%)'}}>
      <div style={{fontFamily: ANTON, fontSize: 82, textAlign: 'center', lineHeight: 1.1}}>RECIBO DE RENTA</div><div style={{borderTop: '5px dashed #999', margin: '16px 0'}} />
      {[['COBRA', 'EAGLES'], ['PAGA', 'TEXANS'], ['MESES PAGADOS', '6'], ['ESTE MES', 'N.º 7']].map(([a, b]) => <div key={a} style={{display: 'flex', justifyContent: 'space-between', fontSize: 56, lineHeight: 1.28}}><span>{a}</span><span>{b}</span></div>)}</div></div></div>
      {t > G.cobro ? <div style={{position: 'absolute', left: 190, top: 505}}><Sello t="¡A PAGAR!" u={t - G.cobro} tam={150} giro={-10} /></div> : null}</Abs>); },
  },
  tumarcador: {
    env: 0.5,
    a3d: (u) => (<><Cam p={[mix(5, 2, u / 2), 4, 46]} m={[0, 10, 0]} fov={46} /><Luces i={0.8} /><Estadio /></>),
    dom: (u, _d, t) => { const b = Math.sin(t * 14) > 0 ? '?' : ' '; return (<><Abs y={240}><Pop u={u} a={0.05}><Rotulo t="TU MARCADOR" tam={165} color={AMARILLO} /></Pop></Abs><Abs y={500}><Tablero w={900}><Fila eq="TEXANS" n={`${b}${b}`} color={ROJO} /><Fila eq="EAGLES" n={`${b}${b}`} color="#00a3ad" /></Tablero></Abs>
      <Abs y={1090}><svg width="150" height="170" viewBox="0 0 150 170" style={{transform: `translateY(${22 * Math.sin(t * 9)}px)`}}><path d="M75 160 L10 85 H48 V10 H102 V85 H140 Z" fill={AMARILLO} stroke={TINTA} strokeWidth="10" strokeLinejoin="round" /></svg></Abs></>); },
  },
  sigueme: {
    fondo: F.azul,
    detras: (u) => <Rayos g={u * 14} op={0.16} />,
    a3d: (u, _d, t) => (<><Cam p={[0, 0.2, 9]} m={[0, 0, 0]} /><Luces /><Casco eq="HOU" p={[mix(-4, -0.95, out(r(u, 0, 0.4))), 1.45, 0]} rot={[0.05, 0.7 + 0.12 * Math.sin(t * 2), 0]} s={0.86} /><Casco eq="PHI" p={[mix(4, 0.95, out(r(u, 0, 0.4))), 1.45, 0]} rot={[0.05, -0.7 - 0.12 * Math.sin(t * 2), 0]} s={0.86} /></>),
    dom: (u, _d, t) => { const c = t - G.click, ap = c > 0; return (<>
      <Abs y={760}><Pop u={u} a={0.1}><Rotulo t="CURIOSIDADES" tam={165} /></Pop></Abs><Abs y={935}><Pop u={u} a={0.2}><Rotulo t="NFL" tam={190} color={AMARILLO} /></Pop></Abs>
      <Abs y={1185}><div style={{fontFamily: ANTON, fontSize: 84, lineHeight: 1.5, color: '#fff', background: ap ? '#3b424d' : '#fe2c55', borderRadius: 24, padding: '0 90px', transform: `scale(${ap ? mix(0.86, 1, elas(cl(c / 0.7))) : 1 + 0.03 * Math.sin(t * 10)})`, boxShadow: '0 20px 50px rgba(0,0,0,.5)'}}>{ap ? 'SIGUIENDO ✓' : '+ SEGUIR'}</div>
        <svg width="120" height="120" viewBox="0 0 24 24" style={{position: 'absolute', left: mix(900, 690, out(r(t, G.click - 0.45, 0.4))), top: mix(300, 70, out(r(t, G.click - 0.45, 0.4)))}}><path d="M5 2 L5 19 L9.5 15 L12.5 22 L15.5 20.7 L12.6 14 L18.5 14 Z" fill="#fff" stroke={TINTA} strokeWidth="1.4" /></svg></Abs></>); },
  },
};
const Record: React.FC<{u: number; eq: string; g: string; p: string}> = ({u, eq, g, p}) => (
  <Abs y={850}><Tablero w={900} style={{transform: `translateY(${mix(500, 0, out(r(u, 0, 0.4)))}px)`}}><div style={{display: 'flex', justifyContent: 'center'}}><Matriz t={eq} tam={96} paso={6} /></div>
    <div style={{display: 'flex', justifyContent: 'space-around', marginTop: 12}}>{[[g, 'GANADOS', '#36e07a'], [p, 'PERDIDOS', '#ff4455']].map(([n, l, c]) => <div key={l} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}><Digitos t={String(Math.round(Number(n) * out(r(u, 0.15, 0.6))))} h={190} color={c} /><Matriz t={l} tam={58} paso={5} color={c} /></div>)}</div></Tablero></Abs>
);
const Brillo: React.FC<{t: number}> = ({t}) => <div style={{position: 'absolute', inset: 0, borderRadius: 40, background: `linear-gradient(115deg, transparent ${(t * 60) % 160 - 40}%, rgba(255,255,255,.35) ${(t * 60) % 160 - 25}%, transparent ${(t * 60) % 160 - 10}%)`}} />;
