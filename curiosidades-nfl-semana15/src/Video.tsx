import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {E, clamp, mix, prog} from './anim';
import {SCENES} from './scenes';
import {Brand, Stadium, Sub, Subtitles} from './ui';
import timeline from '../public/timeline.json';

type TL = {total: number; escenas: {id: number; start: number; end: number}[]; cortes: number[]; subs: Sub[]};
const tl = timeline as unknown as TL;
const TINT: Record<number, string> = {1: '#1a1033', 2: '#062a4a', 3: '#2a2210', 4: '#03323a', 5: '#1b1b22', 6: '#12301e', 7: '#0b1f3a', 8: '#0a2050', 9: '#3a0d05', 10: '#10142a'};

export const DomingoLoco: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const time = frame / fps;
  const escena = tl.escenas.find((e) => time >= e.start && time < e.end) ?? tl.escenas[tl.escenas.length - 1];
  // "punch" de cámara en cada corte (transición cada 2-3 s)
  const lastCut = [...tl.cortes].reverse().find((c) => time >= c) ?? 0;
  const tc = time - lastCut;
  const punch = 1 - E.out(prog(tc, 0, 0.4));
  const isSceneStart = tl.escenas.some((e) => Math.abs(e.start - lastCut) < 0.01);
  const shake = tc < 0.25 ? Math.sin(tc * 120) * 10 * (1 - tc / 0.25) : 0;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Stadium t={time} tint={TINT[escena.id]} dim={escena.id === 5 ? 0.7 : 0} />
      {tl.escenas.map((e) => {
        const S = SCENES[e.id];
        const from = Math.round(e.start * fps), dur = Math.round((e.end - e.start) * fps);
        const cuts = tl.cortes.filter((c) => c >= e.start - 0.001 && c < e.end).map((c) => c - e.start);
        return (
          <Sequence key={e.id} from={from} durationInFrames={dur} layout="none">
            <AbsoluteFill style={{
              transform: `translate(${shake + Math.sin(time * 0.9) * 8}px, ${shake * 0.6 + Math.sin(time * 1.3) * 10}px) scale(${1 + punch * (isSceneStart ? 0.12 : 0.05) + 0.04 * clamp((time - e.start) / (e.end - e.start))}) rotate(${punch * (isSceneStart ? 2 : 0.8) * (Math.round(lastCut * 10) % 2 ? 1 : -1)}deg)`,
              filter: isSceneStart && tc < 0.2 ? `blur(${(1 - tc / 0.2) * 8}px)` : undefined,
            }}>
              <S t={time - e.start} dur={e.end - e.start} cuts={cuts} />
            </AbsoluteFill>
          </Sequence>
        );
      })}
      {/* barrido diagonal de transición entre escenas */}
      {tl.escenas.slice(1).map((e) => {
        const p = prog(time, e.start - 0.18, 0.36);
        if (p <= 0 || p >= 1) return null;
        return <AbsoluteFill key={e.id} style={{background: '#FFD60A', clipPath: `polygon(${mix(-60, 160, p)}% 0, ${mix(-20, 200, p)}% 0, ${mix(-60, 160, p) - 40}% 100%, ${mix(-100, 120, p)}% 100%)`}} />;
      })}
      <Subtitles subs={tl.subs} time={time} />
      {/* marca persistente */}
      <div style={{position: 'absolute', top: 40, left: 40, opacity: escena.id === 10 && time > escena.end - 2.5 ? 0 : 0.95}}><Brand scale={0.9} /></div>
      <div style={{position: 'absolute', top: 58, right: 44, fontFamily: 'sans-serif', fontWeight: 900, fontSize: 30, color: '#fff', background: '#dc2626', padding: '6px 16px', borderRadius: 8, letterSpacing: 2}}>SEMANA 15</div>
      {/* barra de progreso */}
      <div style={{position: 'absolute', left: 0, bottom: 0, height: 10, width: `${clamp(time / tl.total) * 100}%`, background: '#FFD60A'}} />
      <Audio src={staticFile('mezcla.wav')} />
    </AbsoluteFill>
  );
};
export const TOTAL_SECONDS = tl.total;
