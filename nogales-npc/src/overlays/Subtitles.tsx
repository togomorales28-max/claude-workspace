import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {ITEMS, TLItem} from '../lib/timeline';
import {easeOutBack, noise1} from '../lib/anim';
import {noAcc} from '../lib/textures';

type Word = {text: string; hi: boolean};
type Chunk = {words: Word[]; from: number; to: number; speaker: string};

const MAX_WORDS = 4; // nunca mas de 5 palabras en pantalla

const parse = (sub: string): Word[] => {
  const out: Word[] = [];
  let hi = false;
  for (const raw of sub.split(/\s+/)) {
    if (!raw) continue;
    let w = raw;
    const starts = w.includes('*') && w.indexOf('*') <= 2;
    if (starts) hi = true;
    const isHi = hi;
    if (w.lastIndexOf('*') > 0 && (!starts || w.split('*').length > 2)) hi = false;
    w = w.replace(/\*/g, '');
    out.push({text: w, hi: isHi});
  }
  return out;
};

const splitChunks = (it: TLItem): Chunk[] => {
  const words = parse(it.sub ?? '');
  const groups: Word[][] = [];
  let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const punct = /[.,?!…]$/.test(w.text);
    const remaining = words.length - i - 1;
    if (cur.length >= MAX_WORDS || (punct && cur.length >= 2 && remaining !== 1)) {
      groups.push(cur);
      cur = [];
    }
  });
  if (cur.length) {
    // evita una palabra suelta al final
    if (cur.length === 1 && groups.length && groups[groups.length - 1].length < 5) groups[groups.length - 1].push(...cur);
    else groups.push(cur);
  }
  const len = (g: Word[]) => g.reduce((a, w) => a + w.text.length + 2, 0);
  const total = groups.reduce((a, g) => a + len(g), 0);
  let t = it.startFrame;
  return groups.map((g, i) => {
    const d = (it.durFrames * len(g)) / total;
    const c: Chunk = {words: g, from: Math.round(t), to: Math.round(t + d), speaker: it.speaker ?? ''};
    t += d;
    if (i === groups.length - 1) c.to = it.startFrame + it.durFrames + 8;
    return c;
  });
};

export const CHUNKS: Chunk[] = ITEMS.filter((i) => i.type === 'line' && i.sub).flatMap(splitChunks);

const TAGS: Record<string, {name: string; color: string}> = {
  chuy: {name: 'DON CHUY (NPC)', color: '#ffd400'},
  tia: {name: 'TÍA (NPC)', color: '#ff7ad9'},
  chorus: {name: 'TODOS LOS NPC', color: '#ff3b3b'},
  system: {name: 'SISTEMA', color: '#5af0ff'},
};

/** Subtitulos dinamicos: blancos con contorno negro, palabras clave en amarillo */
export const Subtitles: React.FC<{glitch?: number}> = ({glitch = 0}) => {
  const f = useCurrentFrame();
  const c = CHUNKS.find((ch) => f >= ch.from && f < ch.to);
  if (!c) return null;
  const t = f - c.from;
  const s = interpolate(t, [0, 6], [0.6, 1], {extrapolateRight: 'clamp', easing: easeOutBack});
  const y = interpolate(t, [0, 6], [30, 0], {extrapolateRight: 'clamp'});
  const tag = TAGS[c.speaker];
  const shout = c.speaker === 'beto_shout' || c.speaker === 'chorus';
  const jx = glitch > 0.3 && noise1(f * 0.9, 4) > 0.6 ? noise1(f, 9) * 30 * glitch : 0;
  // palabra que "se esta diciendo" (karaoke ligero)
  const per = (c.to - c.from - 8) / c.words.length;
  const active = Math.min(c.words.length - 1, Math.floor(t / Math.max(1, per)));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 1215, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      {tag && (
        <div
          style={{
            fontFamily: "'Press Start 2P'",
            fontSize: 30,
            color: '#000',
            background: tag.color,
            border: '5px solid #000',
            padding: '10px 16px',
            marginBottom: 18,
            transform: `scale(${s})`,
          }}
        >
          {noAcc(tag.name)}
        </div>
      )}
      <div
        style={{
          transform: `translate(${jx}px, ${y}px) scale(${s * (shout ? 1.12 : 1)})`,
          fontFamily: 'Luckiest Guy',
          fontSize: shout ? 104 : 92,
          lineHeight: 1.12,
          textAlign: 'center',
          maxWidth: 940,
          color: '#fff',
          WebkitTextStroke: '15px #000',
          paintOrder: 'stroke fill',
          textShadow: '0 9px 0 rgba(0,0,0,0.55)',
          textTransform: 'uppercase',
          letterSpacing: 1,
        }}
      >
        {c.words.map((w, i) => (
          <span
            key={i}
            style={{
              color: w.hi ? '#ffd400' : '#ffffff',
              display: 'inline-block',
              margin: '0 12px',
              transform: i === active ? 'scale(1.08) translateY(-4px)' : 'none',
            }}
          >
            {w.text}
          </span>
        ))}
      </div>
    </div>
  );
};
