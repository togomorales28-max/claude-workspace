import { spring, useVideoConfig } from "remotion";
import { AMARILLO, TL } from "../datos";
import { TEXTO } from "./Graficos";

type P = (typeof TL.palabras)[number];

/** Agrupa las palabras en golpes de 1-3 palabras, cortando en puntuación y pausas. */
const grupos: P[][] = (() => {
  const out: P[][] = [];
  let g: P[] = [];
  TL.palabras.forEach((w, i) => {
    const prev = TL.palabras[i - 1];
    const corta = g.length >= 3 || (prev && (/[.,?!…:]$/.test(prev.w) || w.ini - prev.fin > 0.3 || prev.frase !== w.frase));
    if (g.length && corta) {
      out.push(g);
      g = [];
    }
    g.push(w);
  });
  if (g.length) out.push(g);
  return out;
})();

export const Subtitulos: React.FC<{ t: number }> = ({ t }) => {
  const { fps } = useVideoConfig();
  const i = grupos.findIndex((g, k) => {
    const sig = grupos[k + 1];
    const fin = sig && sig[0].ini - g[g.length - 1].fin < 0.5 ? sig[0].ini - 0.02 : g[g.length - 1].fin + 0.35;
    return t >= g[0].ini - 0.06 && t < fin;
  });
  if (i < 0) return null;
  const g = grupos[i];
  const pop = spring({ frame: Math.round((t - g[0].ini + 0.06) * fps), fps, config: { damping: 12, stiffness: 220, mass: 0.6 } });
  return (
    <div style={{ position: "absolute", top: 1170, left: 60, right: 60, display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "4px 40px" }}>
      {g.map((w, k) => {
        const activa = t >= w.ini - 0.03 && t < w.fin + 0.05;
        const dicha = t >= w.ini - 0.03;
        const s = activa ? 1.12 : 1;
        const texto = w.w.replace(/[.,]$/, "");
        return (
          <span
            key={k}
            style={{
              fontFamily: TEXTO,
              fontWeight: 900,
              fontSize: 96,
              lineHeight: 1.08,
              textTransform: "uppercase",
              color: w.clave ? AMARILLO : "#fff",
              opacity: dicha ? 1 : 0.55,
              transform: `scale(${s * (0.7 + 0.3 * pop)}) translateY(${(1 - pop) * 30}px)`,
              display: "inline-block",
              WebkitTextStroke: "14px #000",
              paintOrder: "stroke fill",
              textShadow: "0 8px 0 rgba(0,0,0,0.55), 0 0 30px rgba(0,0,0,0.6)",
            }}
          >
            {texto}
          </span>
        );
      })}
    </div>
  );
};
