import React, {useEffect, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {SceneSwitch} from './Scenes';
import T from './timeline.json';
import VO from './vo.json';
import {clamp, easeOutBack, seg} from './util';

const F = '"Lilita One", sans-serif';
const stroke = (w: number, c = '#000') => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill' as const});

/* ---------- word-synced subtitles ---------- */
type W = {w: string; s: number; e: number; line: number};
const SUBS: W[][] = T.vo.map((v) => {
  const vo = VO[v.i]; const words = vo.text.split(' '); const weights = words.map((w) => w.replace(/[^\wáéíóúñ¡!]/gi, '').length + 2 + (/[,.]$/.test(w) ? 4 : 0));
  const tot = weights.reduce((a, b) => a + b, 0); let acc = v.at; const out: W[] = [];
  words.forEach((w, i) => { const d = (weights[i] / tot) * vo.dur; out.push({w, s: acc, e: acc + d, line: 0}); acc += d; });
  let chunk = 0, n = 0; out.forEach((o, i) => { o.line = chunk; n++; if (n >= 3 && (i < out.length - 2 || /[,.]$/.test(o.w))) { chunk++; n = 0; } });
  return out;
});
const HUSS_SUB: W[] = T.huss.map((h, i) => ({w: ['¡HUSS,', 'HUSS,', 'HUSS!'][i], s: h, e: h + 0.85, line: 0}));
const Subtitles: React.FC<{time: number}> = ({time}) => {
  let words: W[] | null = null;
  for (const s of SUBS) if (time >= s[0].s - 0.05 && time <= s[s.length - 1].e + 0.35) words = s;
  if (time >= T.huss[0] - 0.05 && time < T.huss[2] + 1.2) words = HUSS_SUB;
  if (!words) return null;
  const cur = words.findIndex((w) => time >= w.s && time < w.e);
  const curLine = words === HUSS_SUB ? 0 : (cur >= 0 ? words[cur].line : words.filter((w) => w.s <= time).slice(-1)[0]?.line ?? 0);
  const show = words.filter((w) => w.line === curLine && (words === HUSS_SUB ? time >= w.s : true));
  const big = words === HUSS_SUB;
  return (
    <div style={{position: 'absolute', left: 70, right: 150, top: big ? 1000 : 1180, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '4px 40px'}}>
      {show.map((w, i) => {
        const active = time >= w.s && time < w.e; const pop = easeOutBack(seg(time, w.s, w.s + 0.14));
        const spoken = time >= w.s;
        return (
          <span key={i} style={{fontFamily: F, fontSize: big ? 150 : 92, lineHeight: 1.08, color: active ? '#FFE14D' : spoken ? '#fff' : 'rgba(255,255,255,0.55)', ...stroke(big ? 22 : 16), textShadow: '0 8px 0 rgba(0,0,0,0.55)', transform: `scale(${active ? 0.85 + 0.25 * pop : 1}) rotate(${active ? -2 : 0}deg)`, display: 'inline-block', textTransform: 'uppercase'}}>{w.w}</span>
        );
      })}
    </div>
  );
};

/* ---------- game HUD pieces ---------- */
const Chip: React.FC<{children: React.ReactNode; bg?: string; style?: React.CSSProperties}> = ({children, bg = 'rgba(15,18,30,0.82)', style}) => (
  <div style={{fontFamily: F, color: '#fff', fontSize: 46, background: bg, border: '5px solid rgba(255,255,255,0.9)', borderRadius: 22, padding: '12px 28px', boxShadow: '0 10px 0 rgba(0,0,0,0.35)', ...style}}>{children}</div>
);
const PopIn: React.FC<{time: number; at: number; until?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({time, at, until = 999, children, style}) => {
  if (time < at || time > until) return null; const k = easeOutBack(seg(time, at, at + 0.25)); const out = seg(time, until - 0.2, until);
  return <div style={{position: 'absolute', transform: `scale(${k * (1 - out)})`, transformOrigin: 'center', ...style}}>{children}</div>;
};
const Bar: React.FC<{v: number; color: string}> = ({v, color}) => (
  <div style={{width: 560, height: 34, background: 'rgba(0,0,0,0.55)', borderRadius: 17, border: '4px solid #fff', overflow: 'hidden'}}><div style={{width: `${v * 100}%`, height: '100%', background: color}} /></div>
);
const HUD: React.FC<{time: number}> = ({time}) => {
  const S = Object.fromEntries(T.scenes.map((s) => [s.id, s])) as Record<string, {start: number; end: number}>;
  const els: React.ReactNode[] = [];
  // persistent player HUD (top-left) — moved below TikTok top bar
  els.push(
    <div key="ph" style={{position: 'absolute', left: 48, top: 150, display: 'flex', alignItems: 'center', gap: 18, opacity: time > 0.4 ? 1 : 0}}>
      <div style={{width: 96, height: 96, borderRadius: 18, background: '#ff5a1f', border: '5px solid #fff', fontFamily: F, fontSize: 52, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', ...stroke(8)}}>YO</div>
      <div>
        <div style={{fontFamily: F, color: '#fff', fontSize: 40, ...stroke(8)}}>NIVEL {time > S.huss.start + 0.5 ? (time > S.huss.start + 2.5 ? 99 : 50) : 1}</div>
        <Bar v={clamp(0.1 + seg(time, S.entreno.start, S.huss.end) * 0.9)} color="linear-gradient(90deg,#39d353,#b6ff5c)" />
      </div>
    </div>,
  );
  const tIn = (id: string) => time >= S[id].start && time < S[id].end;
  if (tIn('intro')) {
    els.push(<PopIn key="loc" time={time} at={0.5} until={S.intro.end} style={{left: 48, top: 290}}><Chip bg="rgba(214,40,40,0.9)">◉ NOGALES, SONORA</Chip></PopIn>);
    els.push(<PopIn key="scan" time={time} at={1.3} until={S.intro.end} style={{left: 48, top: 400}}><Chip>NPCs detectados: <span style={{color: '#9aa5b1'}}>99,999+</span></Chip></PopIn>);
    els.push(<PopIn key="pl" time={time} at={3.4} until={S.intro.end} style={{left: 48, top: 510}}><Chip bg="rgba(255,190,20,0.95)" style={{color: '#2a1600'}}>Jugadores reales: 1</Chip></PopIn>);
  }
  if (tIn('fila')) {
    const secs = Math.floor(3 * 3600 + 47 * 60 + (time - S.fila.start) * 1400);
    const hh = Math.floor(secs / 3600), mm = Math.floor((secs % 3600) / 60), ss = secs % 60;
    els.push(<PopIn key="wait" time={time} at={S.fila.start + 0.3} until={S.fila.end} style={{left: 48, top: 290}}><Chip bg="rgba(20,60,120,0.9)">TIEMPO DE ESPERA<br /><span style={{fontSize: 84, color: '#FFE14D'}}>{hh}:{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}</span></Chip></PopIn>);
    els.push(<PopIn key="cars" time={time} at={S.fila.start + 2.2} until={S.fila.end} style={{left: 48, top: 520}}><Chip>Carros en fila: {Math.floor(800 + (time - S.fila.start) * 2300).toLocaleString('en-US')}</Chip></PopIn>);
  }
  if (tIn('oxxo')) {
    const t = time - S.oxxo.start;
    if (t > 1.5 && t < 3.1) {
      const k = easeOutBack(seg(t, 1.5, 1.75));
      els.push(<div key="later" style={{position: 'absolute', left: 0, right: 0, top: 560, textAlign: 'center', transform: `scale(${k}) rotate(-3deg)`}}><span style={{fontFamily: F, fontSize: 112, color: '#FFE14D', ...stroke(18, '#5a2a00')}}>3 HORAS DESPUÉS...</span></div>);
    }
    els.push(<PopIn key="q" time={time} at={S.oxxo.start + 0.2} until={S.oxxo.end} style={{left: 48, top: 290}}><Chip>“Ahorita vengo” · 5 min</Chip></PopIn>);
  }
  if (tIn('lluvia')) {
    const n = T.jumps.filter((j) => time >= j + 0.42).length;
    els.push(<PopIn key="pk" time={time} at={S.lluvia.start + 0.5} until={S.lluvia.end} style={{left: 0, right: 0, top: 300, display: 'flex', justifyContent: 'center'}}><Chip bg="rgba(40,120,255,0.9)" style={{fontSize: 58}}>MODO PARKOUR: ACTIVADO</Chip></PopIn>);
    if (n > 0) {
      const last = T.jumps[n - 1] + 0.42; const k = easeOutBack(seg(time, last, last + 0.2));
      els.push(<div key="combo" style={{position: 'absolute', right: 160, top: 470, transform: `scale(${k}) rotate(6deg)`, fontFamily: F, fontSize: 120, color: '#7CFFB2', ...stroke(16, '#063')}}>x{n} COMBO</div>);
    }
  }
  if (tIn('diferente')) {
    els.push(<PopIn key="mc" time={time} at={S.diferente.start + 0.9} until={S.diferente.end} style={{left: 0, right: 0, top: 360, display: 'flex', justifyContent: 'center'}}><Chip bg="rgba(255,190,20,0.95)" style={{color: '#2a1600', fontSize: 60}}>★ PERSONAJE PRINCIPAL ★</Chip></PopIn>);
  }
  if (tIn('entreno')) {
    const t = time - S.entreno.start;
    els.push(
      <PopIn key="quest" time={time} at={S.entreno.start + 0.15} until={S.entreno.end} style={{left: 48, top: 290}}>
        <div style={{background: 'rgba(15,18,30,0.88)', border: '5px solid #FFE14D', borderRadius: 24, padding: '20px 30px', boxShadow: '0 10px 0 rgba(0,0,0,0.35)'}}>
          <div style={{fontFamily: F, fontSize: 38, color: '#FFE14D'}}>NUEVA MISIÓN</div>
          <div style={{fontFamily: F, fontSize: 54, color: '#fff', marginBottom: 12}}>Desbloquear Arizona</div>
          <Bar v={clamp(t / 5.0) * 0.87} color="linear-gradient(90deg,#ffb11f,#ffe14d)" />
        </div>
      </PopIn>,
    );
    for (let k = 0; k < 8; k++) {
      const at = S.entreno.start + 0.3 + k * 0.62; const p = seg(time, at, at + 0.6);
      if (p > 0 && p < 1) els.push(<div key={'xp' + k} style={{position: 'absolute', left: 600 + (k % 3) * 90, top: 900 - p * 160, opacity: 1 - p, fontFamily: F, fontSize: 70, color: '#7CFFB2', ...stroke(12, '#063')}}>+10 XP</div>);
    }
  }
  if (tIn('huss')) {
    T.huss.forEach((h, i) => {
      const p = seg(time, h, h + 0.8);
      if (p > 0 && p < 1) els.push(<div key={'h' + i} style={{position: 'absolute', left: 0, right: 0, top: 430 + i * 30, textAlign: 'center', transform: `scale(${0.6 + easeOutBack(seg(time, h, h + 0.15)) * 0.6}) rotate(${[-8, 7, -3][i]}deg)`, opacity: 1 - seg(p, 0.7, 1), fontFamily: F, fontSize: 210, color: ['#fff', '#FFE14D', '#ff5a1f'][i], ...stroke(26)}}>HUSS!</div>);
    });
    els.push(<PopIn key="str" time={time} at={T.huss[2] + 0.4} until={S.huss.end} style={{left: 0, right: 0, top: 300, display: 'flex', justifyContent: 'center'}}><Chip bg="rgba(214,40,40,0.92)" style={{fontSize: 62}}>FUERZA +9999 · NIVEL 99</Chip></PopIn>);
  }
  if (tIn('frontera') && time < T.blocked) {
    els.push(<PopIn key="obj" time={time} at={S.frontera.start + 0.2} until={T.blocked} style={{left: 48, top: 290}}><Chip>OBJETIVO: llegar a la línea ▸</Chip></PopIn>);
  }
  return <>{els}</>;
};

const SpeedLines: React.FC<{amt: number; seed: number}> = ({amt, seed}) => {
  if (amt <= 0.01) return null;
  const lines = Array.from({length: 46}, (_, i) => { const a = (i / 46) * 360 + ((seed * 37 + i * 53) % 7); return a; });
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: amt}}>
      {lines.map((a, i) => { const r = (a * Math.PI) / 180; const r0 = 420 + ((i * 97 + seed * 13) % 160); return <line key={i} x1={540 + Math.cos(r) * r0} y1={960 + Math.sin(r) * r0 * 1.4} x2={540 + Math.cos(r) * 1600} y2={960 + Math.sin(r) * 2400} stroke="white" strokeWidth={6 + (i % 3) * 5} />; })}
    </svg>
  );
};

const Blocked: React.FC<{time: number}> = ({time}) => {
  if (time < T.blocked) return null;
  const k = easeOutBack(seg(time, T.blocked, T.blocked + 0.35)); const dim = seg(time, T.blocked, T.blocked + 0.3);
  const glitch = time < T.blocked + 0.25 ? Math.sin(time * 300) * 14 : 0;
  const btn = (txt: string, bg: string) => <div style={{fontFamily: F, fontSize: 50, color: '#fff', background: bg, borderRadius: 20, padding: '16px 34px', border: '5px solid #fff', boxShadow: '0 8px 0 rgba(0,0,0,0.4)', ...stroke(6)}}>{txt}</div>;
  return (
    <AbsoluteFill style={{background: `rgba(20,0,0,${0.55 * dim})`, alignItems: 'center', justifyContent: 'center'}}>
      <div style={{transform: `translateX(${glitch}px) scale(${k})`, width: 900, background: 'linear-gradient(180deg,#2b0d12,#120408)', border: '8px solid #ff3b3b', borderRadius: 40, padding: '50px 40px 46px', textAlign: 'center', boxShadow: '0 0 80px rgba(255,40,40,0.65), 0 20px 0 rgba(0,0,0,0.5)', marginTop: -200}}>
        {/* padlock */}
        <div style={{margin: '0 auto 24px', width: 150, height: 170, position: 'relative'}}>
          <div style={{position: 'absolute', left: 30, top: 0, width: 90, height: 100, border: '20px solid #e8e8e8', borderBottom: 'none', borderRadius: '50px 50px 0 0', boxSizing: 'border-box'}} />
          <div style={{position: 'absolute', left: 0, top: 70, width: 150, height: 100, background: '#ff3b3b', borderRadius: 18, border: '6px solid #fff'}} />
          <div style={{position: 'absolute', left: 64, top: 100, width: 22, height: 40, background: '#2b0d12', borderRadius: 11}} />
        </div>
        <div style={{fontFamily: F, fontSize: 104, color: '#ff4a4a', lineHeight: 1, ...stroke(14, '#000')}}>MISIÓN BLOQUEADA</div>
        <div style={{fontFamily: F, fontSize: 70, color: '#fff', marginTop: 22, ...stroke(10)}}>necesitas una visa</div>
        <div style={{fontFamily: F, fontSize: 44, color: '#ffb3b3', marginTop: 18}}>Objeto requerido: VISA  <span style={{color: '#ff4a4a'}}>0 / 1</span></div>
        <div style={{display: 'flex', gap: 30, justifyContent: 'center', marginTop: 40, opacity: seg(time, T.blocked + 0.6, T.blocked + 0.9)}}>{btn('REINTENTAR', '#2e7d32')}{btn('SALIR', '#555')}</div>
      </div>
    </AbsoluteFill>
  );
};

export const Video: React.FC = () => {
  const frame = useCurrentFrame(); const {width, height, fps} = useVideoConfig(); const time = frame / fps;
  const [handle] = useState(() => delayRender('font'));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const f = new FontFace('Lilita One', `url(${staticFile('LilitaOne.ttf')})`);
    f.load().then((ff) => { (document.fonts as any).add(ff); setReady(true); continueRender(handle); });
  }, [handle]);
  if (!ready) return null;
  // transition flash on cuts
  const cut = T.scenes.slice(1).reduce((m, s) => Math.max(m, 1 - Math.abs(time - s.start) / 0.1), 0);
  const huss = T.huss.reduce((m, h) => Math.max(m, time >= h ? Math.max(0, 1 - (time - h) / 0.12) : 0), 0);
  const hussLines = T.huss.reduce((m, h) => Math.max(m, time >= h - 0.05 ? Math.max(0, 1 - (time - h) / 0.6) : 0), 0);
  const lightning = time > 13.8 && time < 19.4 ? Math.max(0, 1 - Math.abs(time - 14.15) * 12) + Math.max(0, 1 - Math.abs(time - 17.05) * 12) : 0;
  const runLines = (time > T.scenes[7].start && time < T.scenes[7].start + 3.0) ? 0.35 : 0;
  const letterbox = time > 19.4 && time < 21.6 ? easeOutBack(seg(time, 19.4, 19.7)) : 0;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{filter: 'contrast(1.08) saturate(1.18)'}}>
        <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05}} camera={{fov: 55, position: [0, 5, 10], near: 0.1, far: 3000}}>
          <SceneSwitch time={time} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}} />
      <SpeedLines amt={Math.max(hussLines, runLines)} seed={frame} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 200 * letterbox, background: '#000'}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 200 * letterbox, background: '#000'}} />
      <HUD time={time} />
      {time < T.blocked + 0.05 && <Subtitles time={time} />}
      <Blocked time={time} />
      {time >= T.blocked && <Subtitles time={time} />}
      <AbsoluteFill style={{background: '#fff', opacity: Math.max(cut * 0.85, huss * 0.7, lightning * 0.6)}} />
    </AbsoluteFill>
  );
};
