import {segmento, useT, type Palabra} from '../lib/tiempo';
import {AMARILLO, ANTON, TINTA} from '../lib/marca';
import {ease} from '../lib/gsap';

const grupos = (ps: Palabra[]) => {
  const out: Palabra[][] = [];
  let g: Palabra[] = [];
  ps.forEach((p, i) => {
    const largo = [...g, p].reduce((n, x) => n + x.w.length + 1, 0);
    if (g.length && (g.length >= 4 || largo > 20)) {
      out.push(g);
      g = [];
    }
    g.push(p);
    if (/[.,?!…]$/.test(p.w) || ps[i + 1]?.linea !== p.linea) {
      out.push(g);
      g = [];
    }
  });
  if (g.length) out.push(g);
  // evita artículos huérfanos al final de un grupo
  for (let i = 0; i < out.length - 1; i++) {
    const u = out[i][out[i].length - 1];
    if (out[i].length > 1 && u.w.length <= 3 && !/[.,?!]$/.test(u.w) && out[i + 1][0].linea === u.linea && out[i + 1].reduce((n, x) => n + x.w.length + 1, 0) + u.w.length < 22) {
      out[i + 1].unshift(out[i].pop()!);
    }
  }
  return out;
};

export const Subtitulos: React.FC<{id: string; y?: number}> = ({id, y = 1425}) => {
  const t = useT();
  const s = segmento(id);
  if (!s) return null;
  const gs = grupos(s.palabras);
  const i = gs.findLastIndex((g) => t >= g[0].ini - 0.03);
  if (i < 0) return null;
  const g = gs[i];
  if (t > g[g.length - 1].fin + 0.7) return null;
  return (
    <div style={{position: 'absolute', left: 90, width: 880, top: y, transform: 'translateY(-50%)', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 24, rowGap: 2}}>
      {g.map((p, k) => {
        const visto = t >= p.ini - 0.03;
        const sale = ease(t, p.ini - 0.03, 0.16, 'back.out(2.2)');
        return (
          <span key={k} style={{
            fontFamily: ANTON, fontSize: 98, lineHeight: 1.16, textTransform: 'uppercase', color: p.clave ? AMARILLO : '#fff',
            WebkitTextStroke: `16px ${TINTA}`, paintOrder: 'stroke fill', opacity: visto ? 1 : 0,
            transform: `translateY(${(1 - sale) * 26}px) scale(${0.86 + 0.14 * sale})`, letterSpacing: 0.5,
          }}>{p.w.replace(/[.,]+$/, (m) => (m.length > 1 ? '…' : ''))}</span>
        );
      })}
    </div>
  );
};
