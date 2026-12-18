import React, {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {sp} from '../util';

type W = {text: string; start: number; end: number; line: number};
type Chunk = {words: W[]; start: number; end: number};

const MAX_CHARS = 19;
const clean = (t: string) => t.replace(/[.,]/g, '');

export function buildChunks(words: W[]): Chunk[] {
  const chunks: Chunk[] = [];
  let cur: W[] = [];
  const flush = () => {
    if (cur.length) chunks.push({words: cur, start: cur[0].start, end: cur[cur.length - 1].end});
    cur = [];
  };
  words.forEach((w, i) => {
    const len = cur.reduce((a, b) => a + b.text.length + 1, 0) + w.text.length;
    if (cur.length && (len > MAX_CHARS || cur[0].line !== w.line)) flush();
    cur.push(w);
    const next = words[i + 1];
    if (/[,.?]$/.test(w.text) || (next && next.start - w.end > 0.35)) flush();
  });
  flush();
  // Duración visible: hasta el siguiente bloque (máx. 0.5 s después de terminar)
  return chunks.map((c, i) => {
    const nxt = chunks[i + 1];
    const end = Math.min(c.end + 0.5, nxt ? nxt.start - 0.02 : c.end + 0.5);
    return {...c, end};
  });
}

export const Captions: React.FC<{words: W[]; y?: number}> = ({words, y = 1330}) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const chunks = useMemo(() => buildChunks(words), [words]);
  const idx = chunks.findIndex((c) => t >= c.start - 0.06 && t < c.end);
  if (idx < 0) return null;
  const c = chunks[idx];
  const inF = Math.round((c.start - 0.06) * 30);
  const enter = sp(frame, inF, {damping: 14, stiffness: 220, mass: 0.6});
  const outF = Math.round(c.end * 30);
  const leave = Math.max(0, Math.min(1, (outF - frame) / 3));
  return (
    <div
      style={{
        position: 'absolute',
        left: 70,
        right: 150,
        top: y,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '6px 4px',
        zIndex: 800,
        opacity: leave,
        transform: `translateY(${(1 - enter) * 26}px) scale(${0.92 + enter * 0.08})`,
      }}
    >
      {c.words.map((w, i) => {
        const nextStart = c.words[i + 1]?.start ?? c.end;
        const active = t >= w.start - 0.04 && t < nextStart - 0.02;
        const spoken = t >= w.start - 0.04;
        const pop = sp(frame, Math.round((w.start - 0.04) * 30), {damping: 12, stiffness: 260, mass: 0.5});
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              fontFamily: F.sans,
              fontWeight: 800,
              fontSize: 68,
              lineHeight: 1.12,
              letterSpacing: '-0.025em',
              color: active ? C.ink : spoken ? C.paper : 'rgba(243,240,234,0.42)',
              textShadow: active ? 'none' : '0 4px 24px rgba(0,0,0,0.65), 0 2px 4px rgba(0,0,0,0.5)',
              padding: '2px 16px 6px',
              borderRadius: 16,
              background: active ? C.coral : 'transparent',
              boxShadow: active ? '0 10px 30px -8px rgba(255,91,54,0.6)' : 'none',
              transform: active ? `translateY(${-3 * pop}px) scale(${0.9 + 0.1 * pop}) rotate(-1deg)` : 'none',
            }}
          >
            {clean(w.text)}
          </span>
        );
      })}
    </div>
  );
};
