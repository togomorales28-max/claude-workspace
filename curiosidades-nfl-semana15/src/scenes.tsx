import React, {useMemo} from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {E, clamp, mix, prog, useGsapTimeline} from './anim';
import {Helmet, StadiumLights} from './Helmet';
import {RESULTADOS, T, YELLOW} from './teams';
import {ANTON, Brand, GameClock, INTER, LED, Scoreboard, Stamp, StatChip} from './ui';

export type SceneProps = {t: number; dur: number; cuts: number[]};
const W = 1080, H = 1920;

const Canvas3D: React.FC<{children: React.ReactNode; fov?: number; cam?: [number, number, number]}> = ({children, fov = 32, cam = [0, 0, 14]}) => {
  const {width, height} = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} camera={{fov, position: cam}} gl={{antialias: true}}>
      <StadiumLights />
      {children}
    </ThreeCanvas>
  );
};

const Top: React.FC<{children: React.ReactNode; y?: number}> = ({children, y = 170}) => (
  <div style={{position: 'absolute', top: y, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>{children}</div>
);
const Bottom: React.FC<{children: React.ReactNode; y?: number}> = ({children, y = 1560}) => (
  <div style={{position: 'absolute', top: y, left: 50, right: 50, display: 'flex', justifyContent: 'center'}}>{children}</div>
);
const Flash: React.FC<{t: number; at: number; color?: string}> = ({t, at, color = '#fff'}) => {
  const o = t >= at ? Math.exp(-(t - at) * 9) : 0;
  return o > 0.01 ? <AbsoluteFill style={{background: color, opacity: o * 0.85}} /> : null;
};
const shotIndex = (t: number, cuts: number[]) => cuts.filter((c) => t >= c - 0.001).length - 1;

/** Dos cascos que vuelan, chocan en `hit` (s) y luego siguen vivos: giran, flotan y la cámara orbita. */
const Clash: React.FC<{a: string; b: string; t: number; hit?: number; y?: number; spread?: number; scale?: number; orbit?: number}> = ({a, b, t, hit = 0.55, y = 0.15, spread = 1.5, scale = 1.0, orbit = 1}) => {
  const p = E.in(prog(t, 0, hit));
  const after = Math.max(0, t - hit);
  const recoil = after > 0 ? 0.45 * Math.sin(Math.min(after * 9, Math.PI)) * Math.exp(-after * 2) : 0;
  // tras el choque se separan un poco y respiran
  const sep = after > 0 ? 0.35 * E.out(clamp(after / 1.2)) + 0.12 * Math.sin(after * 2.1) : 0;
  const x = mix(6.5, spread * scale, p) + recoil + sep;
  const wob = after > 0 ? Math.sin(after * 30) * Math.exp(-after * 6) * 0.3 : 0;
  const turn = after > 0 ? 0.45 * Math.sin(after * 1.4) : 0;          // giran la cabeza
  const nod = after > 0 ? 0.12 * Math.sin(after * 2.3 + 1) : 0;        // cabeceo
  const bob = Math.sin(t * 2.2) * 0.12;
  const spinIn = (1 - p) * Math.PI * 1.2;                              // entran girando
  // órbita de cámara: el grupo rota lentamente y hace dolly
  const gy = orbit * (0.45 * Math.sin(t * 0.55) + (after > 0 ? -0.25 * E.out(clamp(after / 1.5)) : 0.3));
  const gx = orbit * 0.12 * Math.sin(t * 0.8);
  const gz = orbit * Math.min(1.6, after * 0.45);
  return (
    <group rotation={[gx, gy, 0]} position={[0, 0, gz]}>
      <Helmet team={T[a]} position={[-x, y + bob, 0]} rotation={[0.05 + wob + nod, Math.PI / 2 - 0.35 + turn - spinIn, 0.08 + wob]} scale={scale} />
      <Helmet team={T[b]} position={[x, y - bob, 0]} rotation={[0.05 - wob - nod, -Math.PI / 2 + 0.35 - turn + spinIn, -0.08 - wob]} scale={scale} />
    </group>
  );
};

/** Carrusel 3D de cascos girando alrededor del título. */
const Carousel: React.FC<{t: number; teams: string[]; y?: number; r?: number}> = ({t, teams, y = 0.1, r = 2.1}) => (
  <group position={[0, y, -2.2]} rotation={[0.3, t * 0.9, 0]}>
    {teams.map((k, i) => {
      const a = (i / teams.length) * Math.PI * 2;
      return <Helmet key={k} team={T[k]} position={[Math.sin(a) * r, Math.sin(t * 2.5 + i) * 0.25, Math.cos(a) * r]} rotation={[0, a + t * 1.5, 0]} scale={0.55} />;
    })}
  </group>
);

// ======================================================= 1. GANCHO
export const S1: React.FC<SceneProps> = ({t, dur}) => {
  // cada choque es un partido distinto (nada se repite)
  const pairs: [string, string][] = [['BAL', 'PIT'], ['CAR', 'CIN'], ['DEN', 'LV'], ['JAX', 'HOU'], ['LAR', 'DAL'], ['GB', 'MIA']];
  const flip = Math.floor(clamp((t - 1.0) / 0.32, 0, 99));
  const showBoards = t > 1.0 && t < dur * 0.55;
  const r = RESULTADOS[flip % RESULTADOS.length];
  const clockStart = dur * 0.55 - 1.4;
  const titleAt = dur * 0.55;
  const g = useGsapTimeline({s: 0, r: 0}, (tl, o) => {
    tl.fromTo(o, {s: 3, r: -12}, {s: 1, r: -4, duration: 0.5, ease: 'back.out(2.5)'});
  }, t - titleAt);
  const seg = titleAt / pairs.length;
  const ci = Math.min(pairs.length - 1, Math.floor(t / seg));
  const pair = pairs[ci];
  return (
    <AbsoluteFill>
      <Canvas3D>
        {t < titleAt
          ? <Clash key={ci} a={pair[0]} b={pair[1]} t={t - ci * seg} hit={Math.min(0.45, seg * 0.5)} />
          : <Carousel t={t - titleAt} teams={['CAR', 'NO', 'JAX', 'PIT', 'GB', 'NYG', 'NYJ', 'LAR', 'DEN', 'BAL']} />}
      </Canvas3D>
      <Flash t={t - ci * seg} at={Math.min(0.45, seg * 0.5)} />
      {showBoards && (
        <Top y={210}>
          <div style={{transform: `rotate(${(flip % 2 ? 1 : -1) * 2}deg)`}}>
            <Scoreboard key={flip} home={r[0]} hs={r[1]} away={r[2]} as={r[3]} t={(t - 1.0) % 0.32 + 0.3} count={0.15} width={860} label="SEMANA 15" />
          </div>
        </Top>
      )}
      {t > clockStart && t < titleAt && (
        <Top y={330}><GameClock seconds={(titleAt - t) * (3 / 1.4)} /></Top>
      )}
      {t >= titleAt && (
        <Top y={210}>
          <div style={{textAlign: 'center', transform: `scale(${g.s}) rotate(${g.r}deg)`}}>
            <div style={{fontFamily: ANTON, fontSize: 112, color: '#fff', lineHeight: 0.95, WebkitTextStroke: '5px #000', paintOrder: 'stroke fill', textShadow: '0 10px 0 #000'}}>EL DOMINGO</div>
            <div style={{fontFamily: ANTON, fontSize: 150, color: YELLOW, lineHeight: 0.95, WebkitTextStroke: '6px #000', paintOrder: 'stroke fill', textShadow: '0 10px 0 #000'}}>MÁS LOCO</div>
            <div style={{fontFamily: ANTON, fontSize: 96, color: '#fff', lineHeight: 1, WebkitTextStroke: '5px #000', paintOrder: 'stroke fill', textShadow: '0 10px 0 #000'}}>DE LA NFL</div>
          </div>
        </Top>
      )}
      <Flash t={t} at={titleAt} color={YELLOW} />
    </AbsoluteFill>
  );
};

// ======================================================= 2. PANTHERS 45-20 BENGALS (barrera naranja)
const Barrier: React.FC<{t: number; hit: number}> = ({t, hit}) => {
  const blocks = useMemo(() => {
    const out: {p: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3; c: string}[] = [];
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) {
      const p = new THREE.Vector3(-2.1 + i * 0.7, -2.9 + j * 0.7, 0.6);
      const d = p.clone().setZ(0).normalize();
      out.push({p, v: new THREE.Vector3(d.x * (2 + rnd() * 5), d.y * (2 + rnd() * 5) + 3, 4 + rnd() * 8),
        w: new THREE.Vector3(rnd() * 8, rnd() * 8, rnd() * 8), c: (i + j) % 2 ? '#FB4F14' : '#111111'});
    }
    return out;
  }, []);
  const k = Math.max(0, t - hit);
  return (
    <>
      {blocks.map((b, i) => (
        <mesh key={i} position={[b.p.x + b.v.x * k, b.p.y + b.v.y * k - 9.8 * k * k * 0.5, b.p.z + b.v.z * k]}
          rotation={[b.w.x * k, b.w.y * k, b.w.z * k]}>
          <boxGeometry args={[0.66, 0.66, 0.3]} />
          <meshStandardMaterial color={b.c} metalness={0.2} roughness={0.5} />
        </mesh>
      ))}
    </>
  );
};
export const S2: React.FC<SceneProps> = ({t, cuts}) => {
  const hit = 1.15;
  const z = t < hit ? mix(-14, 0.3, E.in(prog(t, 0, hit))) : 0.3 + Math.min(1.5, (t - hit) * 3);
  const sh = shotIndex(t, cuts);
  return (
    <AbsoluteFill>
      <Canvas3D cam={[0, 0.3, 14]}>
        <Barrier t={t} hit={hit} />
        <Helmet team={T.CAR} position={[0, -0.1, z - 2]} rotation={[0.15, t < hit ? 0 : 0.6 * Math.sin((t - hit) * 1.5), 0]} scale={1.25} glow={t > hit ? 1 : 0} />
      </Canvas3D>
      <Flash t={t} at={hit} color="#FB4F14" />
      {t > hit + 0.3 && <Top><Scoreboard home="CAR" hs={45} away="CIN" as={20} t={t - hit - 0.3} final="Carolina 8-6 · 2 victorias seguidas" /></Top>}
      <Bottom>
        {sh === 1 && <StatChip key="a" t={t - cuts[1]} big="4 PASES DE TD" small="Bryce Young · 340 yardas" />}
        {sh === 2 && <StatChip key="b" t={t - cuts[2]} big="171 YARDAS" small="Tetairoa McMillan · 2 TD" from="right" />}
        {sh >= 3 && <Stamp key="c" t={t - cuts[3]} text="CAMPEÓN NFC SUR" color={YELLOW} />}
      </Bottom>
    </AbsoluteFill>
  );
};

// ======================================================= 3. SAINTS 32-20 BUCS
export const S3: React.FC<SceneProps> = ({t, cuts}) => {
  const sh = shotIndex(t, cuts);
  return (
    <AbsoluteFill>
      <Canvas3D><Clash a="NO" b="TB" t={t} hit={0.5} /></Canvas3D>
      <Flash t={t} at={0.5} color="#D3BC8D" />
      <Top><Scoreboard home="NO" hs={32} away="TB" as={20} t={t - 0.2} final="Tampa Bay 5-9" /></Top>
      <Bottom>
        {sh === 0 && t > 1.1 && <StatChip key="a" t={t - 1.1} big="5 PÉRDIDAS" small="de balón de Tampa Bay" color="#FF7900" />}
        {sh === 1 && <StatChip key="b" t={t - cuts[1]} big="SACK · FF · FR · INT" small="Chase Young · 1º desde 2018" from="right" />}
        {sh >= 2 && <Stamp key="c" t={t - cuts[2]} text="BUCS ELIMINADOS" color="#ef4444" rot={6} size={84} />}
      </Bottom>
    </AbsoluteFill>
  );
};

// ======================================================= 4. JAGUARS 16-10 TEXANS + corona
const Crown: React.FC<{y: number; rot: number}> = ({y, rot}) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({color: '#D7A22A', metalness: 0.95, roughness: 0.18, emissive: '#5a3a00', emissiveIntensity: 0.4}), []);
  const gem = useMemo(() => new THREE.MeshStandardMaterial({color: '#00A3AD', metalness: 0.3, roughness: 0.1, emissive: '#00A3AD', emissiveIntensity: 0.6}), []);
  return (
    <group position={[0, y, 0]} rotation={[0.15, rot, 0]}>
      <mesh material={mat}><cylinderGeometry args={[0.8, 0.8, 0.38, 48, 1, true]} /></mesh>
      <mesh material={mat} position={[0, -0.2, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.8, 0.06, 12, 48]} /></mesh>
      {Array.from({length: 8}).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <group key={i}>
            <mesh material={mat} position={[Math.sin(a) * 0.8, 0.45, Math.cos(a) * 0.8]}><coneGeometry args={[0.16, 0.55, 12]} /></mesh>
            <mesh material={gem} position={[Math.sin(a) * 0.8, 0.78, Math.cos(a) * 0.8]}><sphereGeometry args={[0.08, 12, 12]} /></mesh>
          </group>
        );
      })}
    </group>
  );
};
export const S4: React.FC<SceneProps> = ({t, dur, cuts}) => {
  const sh = shotIndex(t, cuts);
  const crownAt = Math.max(1.2, dur - 3.2);
  const cy = mix(6.5, 0.98, E.bounce(prog(t, crownAt, 0.9)));
  return (
    <AbsoluteFill>
      <Canvas3D cam={[0, 0.3, 14]}>
        <Helmet team={T.JAX} position={[0, -0.35, 0]} rotation={[0.1, 0.5 + Math.sin(t * 0.9) * 0.35, 0]} scale={1.28} glow={t > crownAt + 0.9 ? 0.8 : 0} />
        {t > crownAt - 0.1 && <Crown y={cy} rot={t * 1.2} />}
      </Canvas3D>
      <Flash t={t} at={crownAt + 0.9} color="#D7A22A" />
      <Top><Scoreboard home="JAX" hs={16} away="HOU" as={10} t={t - 0.2} label="FINAL · EN HOUSTON" final="Jacksonville 10-4" /></Top>
      <Bottom>
        {t < crownAt + 0.9 && sh === 0 && t > 0.9 && <StatChip key="a" t={t - 0.9} big="SIN LAWRENCE" small="Quinn Ewers, 1ª titularidad" color="#00A3AD" />}
        {t < crownAt + 0.9 && sh >= 1 && <StatChip key="b" t={t - cuts[1]} big="3 ROBOS DE BALÓN" small="La defensa ganó el título" from="right" color="#00A3AD" />}
        {t >= crownAt + 0.9 && <Stamp key="c" t={t - crownAt - 0.9} text="CAMPEÓN AFC SUR" color="#D7A22A" />}
      </Bottom>
    </AbsoluteFill>
  );
};

// ======================================================= 5. RAVENS 13-13 STEELERS (la música se detiene)
export const S5: React.FC<SceneProps> = ({t, cuts}) => {
  const sh = shotIndex(t, cuts);
  const glitch = t > 0.55 && t < 1.3 ? Math.sin(t * 90) * 14 : 0;
  return (
    <AbsoluteFill style={{filter: `saturate(${t < 0.55 ? 1 : 0.55})`}}>
      <Canvas3D><Clash a="BAL" b="PIT" t={t < 0.55 ? 0 : 0.45} hit={0.5} spread={1.35} /></Canvas3D>
      <Flash t={t} at={0.55} />
      {t > 0.55 && <Top><Scoreboard home="BAL" hs={13} away="PIT" as={13} t={t - 0.55} count={0.01} label="FINAL · TIEMPO EXTRA" final="Nadie anotó en el tiempo extra" /></Top>}
      {t > 0.55 && sh <= 1 && (
        <div style={{position: 'absolute', top: 720, left: 0, right: 0, textAlign: 'center', transform: `translateX(${glitch}px)`}}>
          <span style={{fontFamily: ANTON, fontSize: 230, color: '#fff', letterSpacing: 8, textShadow: `${-glitch / 2}px 0 #ff004c, ${glitch / 2}px 0 #00e5ff, 0 12px 0 #000`, WebkitTextStroke: '6px #000', paintOrder: 'stroke fill'}}>EMPATE</span>
        </div>
      )}
      <Bottom>
        {sh === 1 && <StatChip key="a" t={t - cuts[1]} big="13 - 13" small="Ni siquiera el tiempo extra" color="#cbd5e1" />}
        {sh >= 2 && <StatChip key="b" t={t - cuts[2]} big="1ª VEZ EN LA HISTORIA" small="de la rivalidad sin ganador" from="right" />}
      </Bottom>
    </AbsoluteFill>
  );
};

// ======================================================= 6. PACKERS 28-7 DOLPHINS
export const S6: React.FC<SceneProps> = ({t, cuts}) => {
  const sh = shotIndex(t, cuts);
  return (
    <AbsoluteFill>
      <Canvas3D><Clash a="GB" b="MIA" t={t} hit={0.5} /></Canvas3D>
      <Flash t={t} at={0.5} color="#FFB612" />
      <Top><Scoreboard home="GB" hs={28} away="MIA" as={7} t={t - 0.2} label="FINAL · LAMBEAU FIELD" final="Green Bay 8-6" /></Top>
      <Bottom>
        {sh === 0 && t > 1.0 && <StatChip key="a" t={t - 1.0} big="3 TD DE LOVE" small="2 por pase + 1 por tierra" color="#FFB612" />}
        {sh === 1 && <StatChip key="b" t={t - cuts[1]} big="21-0" small="Parcial tras el 7-7" from="right" color="#FFB612" />}
        {sh >= 2 && <StatChip key="c" t={t - cuts[2]} big="MIAMI 1-13" small="13 derrotas en 14 partidos" color="#008E97" />}
      </Bottom>
    </AbsoluteFill>
  );
};

// ======================================================= 7. RESUMEN RÁPIDO (cada marcador con transición distinta)
const RAPIDOS: [string, number, string, number, string][] = [
  ['NYG', 21, 'CLE', 13, 'Remontada desde 0-10'],
  ['TEN', 20, 'IND', 14, 'Ganaban 20-0 y aguantaron'],
  ['ATL', 22, 'WAS', 21, 'TD en 4º down + conversión de 2 · 0:25'],
  ['NYJ', 35, 'ARI', 14, '35 puntos: su máximo del año'],
];
export const S7: React.FC<SceneProps> = ({t, dur}) => {
  const d = dur / 4;
  const i = Math.min(3, Math.floor(t / d));
  const lt = t - i * d;
  const p = E.expo(prog(lt, 0, 0.4));
  const [h, hs, a, as, note] = RAPIDOS[i];
  const tr = [
    `translateX(${(1 - p) * 1100}px)`,
    `scale(${mix(0.2, 1, p)}) rotate(${(1 - p) * -25}deg)`,
    `perspective(1400px) rotateY(${(1 - p) * 180}deg)`,
    `translateY(${(1 - p) * -900}px)`,
  ][i];
  const clip = i === 3 ? `inset(0 0 ${(1 - p) * 100}% 0)` : undefined;
  return (
    <AbsoluteFill>
      <Canvas3D><Clash key={i} a={h} b={a} t={lt} hit={0.35} scale={0.9} /></Canvas3D>
      <Flash t={lt} at={0.35} color={T[h].accent} />
      <div style={{position: 'absolute', top: 120, left: 0, right: 0, textAlign: 'center', fontFamily: ANTON, fontSize: 64, color: YELLOW, letterSpacing: 6, textShadow: '0 6px 0 #000'}}>
        REPASO RÁPIDO · {i + 1}/4
      </div>
      <Top y={250}><div style={{transform: tr, clipPath: clip}}><Scoreboard key={i} home={h} hs={hs} away={a} as={as} t={lt} count={0.5} /></div></Top>
      <Bottom><StatChip key={i} t={lt - 0.45} big={`${T[h].name.toUpperCase()}`} small={note} from={i % 2 ? 'right' : 'left'} color={T[h].accent} /></Bottom>
    </AbsoluteFill>
  );
};

// ======================================================= 8. RAMS 30-23 COWBOYS
export const S8: React.FC<SceneProps> = ({t, cuts}) => {
  const sh = shotIndex(t, cuts);
  return (
    <AbsoluteFill>
      <Canvas3D><Clash a="LAR" b="DAL" t={t} hit={0.5} /></Canvas3D>
      <Flash t={t} at={0.5} color="#FFA300" />
      <Top><Scoreboard home="LAR" hs={30} away="DAL" as={23} t={t - 0.2} label="FINAL · EN LOS ÁNGELES" final="Dallas ganaba 13-7 al descanso" /></Top>
      <Bottom>
        {sh === 0 && t > 1.0 && <StatChip key="a" t={t - 1.0} big="16 PUNTOS SEGUIDOS" small="Rams en el 3er cuarto" color="#FFA300" />}
        {sh === 1 && <StatChip key="b" t={t - cuts[1]} big="2 STRIP-SACKS" small="Myles Garrett" from="right" color="#FFA300" />}
        {sh >= 2 && <Stamp key="c" t={t - cuts[2]} text="DALLAS ELIMINADO" color="#ef4444" rot={-6} size={84} />}
      </Bottom>
    </AbsoluteFill>
  );
};

// ======================================================= 9. BRONCOS 31-30 RAIDERS (latidos, diferencia de 1)
export const S9: React.FC<SceneProps> = ({t, cuts}) => {
  const sh = shotIndex(t, cuts);
  const beatT = (t - 0.4) % 0.85;
  const pulse = t > 0.4 ? Math.exp(-beatT * 7) + 0.6 * Math.exp(-Math.max(0, beatT - 0.18) * 7) * (beatT > 0.18 ? 1 : 0) : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: `radial-gradient(70% 50% at 50% 50%, rgba(220,38,38,${0.25 * pulse}), transparent)`}} />
      <Canvas3D><Clash a="DEN" b="LV" t={t} hit={0.5} scale={1.0 + pulse * 0.05} /></Canvas3D>
      <Flash t={t} at={0.5} color="#FB4F14" />
      <Top><Scoreboard home="DEN" hs={31} away="LV" as={30} t={t - 0.2} pulse={pulse} label="FINAL · LAS VEGAS" final="Diferencia: 1 punto" /></Top>
      {sh === 1 && (
        <div style={{position: 'absolute', top: 780, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${1 + pulse * 0.05})`}}>
          <GameClock seconds={40} color="#f87171" />
        </div>
      )}
      <Bottom>
        {sh === 0 && t > 1.0 && <StatChip key="a" t={t - 1.0} big="BO NIX → FRANKLIN" small="TD de 14 yardas a 0:40" color="#FB4F14" />}
        {sh === 1 && <StatChip key="b" t={t - cuts[1]} big="INTERCEPCIÓN" small="Riley Moss sella el triunfo" from="right" color="#FB4F14" />}
        {sh === 2 && <StatChip key="c" t={t - cuts[2]} big="DENVER 11-3" small="11ª victoria de la temporada" color="#FB4F14" />}
        {sh >= 3 && <StatChip key="d" t={t - cuts[3]} big="18 SEGUIDAS" small="Victorias por una posesión" from="right" color={YELLOW} />}
      </Bottom>
    </AbsoluteFill>
  );
};

// ======================================================= 10. MOSAICO + INTERACCIÓN + MARCA
export const S10: React.FC<SceneProps> = ({t, dur}) => {
  const endAt = dur - 2.4;
  const mosaicOut = E.inOut(prog(t, endAt - 0.4, 0.4));
  return (
    <AbsoluteFill>
      {t >= endAt - 0.1 && (
        <Canvas3D><Clash a="BAL" b="PIT" t={t - endAt} hit={0.5} y={-1.1} /></Canvas3D>
      )}
      <div style={{position: 'absolute', top: 150, left: 40, right: 40, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, opacity: 1 - mosaicOut, transform: `scale(${1 - mosaicOut * 0.3})`}}>
        {RESULTADOS.map(([h, hs, a, as], i) => {
          const p = E.back(prog(t, 0.08 * i, 0.4));
          const tie = hs === as;
          return (
            <div key={i} style={{
              transform: `translateY(${(1 - p) * 300}px) rotateX(${(1 - p) * 90}deg)`, opacity: clamp(p * 2),
              background: '#0b1220', border: `3px solid ${tie ? YELLOW : '#2b3446'}`, borderRadius: 18, padding: '12px 18px',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              gridColumn: i === 10 ? '1 / span 2' : undefined,
            }}>
              <span style={{fontFamily: ANTON, fontSize: 46, color: '#fff', background: T[h].accent, padding: '0 12px', borderRadius: 8}}>{h}</span>
              <span style={{fontFamily: LED, fontWeight: 900, fontSize: 52, color: YELLOW, textShadow: `0 0 14px ${YELLOW}`}}>{hs}-{as}</span>
              <span style={{fontFamily: ANTON, fontSize: 46, color: '#fff', background: T[a].accent, padding: '0 12px', borderRadius: 8}}>{a}</span>
            </div>
          );
        })}
      </div>
      {t > 1.4 && t < endAt && (
        <div style={{position: 'absolute', top: 1560, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
          <div style={{transform: `scale(${E.back(prog(t, 1.4, 0.4))})`, background: YELLOW, color: '#000', fontFamily: ANTON, fontSize: 64, padding: '14px 36px', borderRadius: 40, boxShadow: '0 20px 50px rgba(0,0,0,.6)'}}>
            💬 ¡DÉJALO EN LOS COMENTARIOS!
          </div>
        </div>
      )}
      {t >= endAt && (
        <div style={{position: 'absolute', top: 360, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 40}}>
          <div style={{transform: `scale(${mix(0.3, 1, E.back(prog(t, endAt + 0.45, 0.5)))})`, opacity: clamp((t - endAt - 0.45) * 4)}}><Brand scale={2.1} /></div>
          <div style={{fontFamily: INTER, fontWeight: 900, fontSize: 40, color: '#fff', letterSpacing: 4, opacity: clamp((t - endAt - 0.9) * 3)}}>SÍGUEME PARA MÁS · SEMANA 15</div>
        </div>
      )}
      <Flash t={t} at={endAt + 0.5} color={YELLOW} />
    </AbsoluteFill>
  );
};

export const SCENES: Record<number, React.FC<SceneProps>> = {1: S1, 2: S2, 3: S3, 4: S4, 5: S5, 6: S6, 7: S7, 8: S8, 9: S9, 10: S10};
export {W, H};
