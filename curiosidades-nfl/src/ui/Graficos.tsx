import { continueRender, delayRender, Easing, interpolate, spring, staticFile, useVideoConfig } from "remotion";
import { AMARILLO, Equipo } from "../datos";

// Fuentes con licencia SIL OFL 1.1 (uso comercial permitido), servidas desde public/fonts.
export const TITULO = "Anton";
export const TEXTO = "Barlow Condensed";
const fuentes: [string, string, string][] = [
  ["Anton", "Anton-400.woff2", "400"],
  ["Barlow Condensed", "BarlowCondensed-600.woff2", "600"],
  ["Barlow Condensed", "BarlowCondensed-800.woff2", "800"],
  ["Barlow Condensed", "BarlowCondensed-900.woff2", "900"],
];
if (typeof document !== "undefined") {
  const h = delayRender("fuentes");
  Promise.all(
    fuentes.map(([fam, archivo, peso]) =>
      new FontFace(fam, `url(${staticFile("fonts/" + archivo)}) format("woff2")`, { weight: peso }).load().then((f) => document.fonts.add(f)),
    ),
  ).then(() => continueRender(h));
}

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const useEntrada = (local: number, t0: number, dur = 0.5) => {
  const { fps } = useVideoConfig();
  const f = Math.round((local - t0) * fps);
  return f < 0 ? 0 : spring({ frame: f, fps, config: { damping: 14, stiffness: 140, mass: 0.8 }, durationInFrames: Math.round(dur * fps * 2) });
};

/** Número que cuenta desde 0 hasta `valor`. */
export const Contador: React.FC<{ valor: number; local: number; t0: number; dur?: number; sufijo?: string }> = ({ valor, local, t0, dur = 0.9, sufijo = "" }) => {
  const v = interpolate(local, [t0, t0 + dur], [0, valor], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <>
      {Math.round(v)}
      {sufijo}
    </>
  );
};

/** Tarjeta de récord de un equipo: CIUDAD  V-D con contador. */
export const Record: React.FC<{ eq: Equipo; local: number; t0: number; lado?: "izq" | "der"; grande?: boolean; etiqueta?: string }> = ({
  eq,
  local,
  t0,
  lado = "izq",
  grande = false,
  etiqueta,
}) => {
  const e = useEntrada(local, t0);
  const dx = (lado === "izq" ? -1 : 1) * (1 - e) * 600;
  const fs = grande ? 210 : 150;
  return (
    <div
      style={{
        transform: `translateX(${dx}px) skewX(-8deg)`,
        opacity: Math.min(1, e * 1.5),
        display: "flex",
        alignItems: "stretch",
        background: `linear-gradient(100deg, ${eq.c1} 0%, ${eq.c1}ee 60%, ${eq.c2}cc 100%)`,
        borderLeft: `14px solid ${eq.c2}`,
        boxShadow: `0 20px 60px rgba(0,0,0,0.55), 0 0 40px ${eq.c1}66`,
        padding: grande ? "18px 40px 10px" : "14px 34px 6px",
        minWidth: grande ? 760 : 700,
        justifyContent: "space-between",
      }}
    >
      <div style={{ transform: "skewX(8deg)", display: "flex", flexDirection: "column", justifyContent: "center" }}>
        {etiqueta && <div style={{ fontFamily: TEXTO, fontWeight: 800, fontSize: 34, color: AMARILLO, letterSpacing: 3 }}>{etiqueta}</div>}
        <div style={{ fontFamily: TITULO, fontSize: grande ? 96 : 76, color: "#fff", lineHeight: 1, textTransform: "uppercase", textShadow: "0 4px 0 rgba(0,0,0,0.3)" }}>
          {eq.ciudad}
        </div>
        <div style={{ fontFamily: TEXTO, fontWeight: 800, fontSize: 38, color: "rgba(255,255,255,0.85)", letterSpacing: 6, textTransform: "uppercase" }}>{eq.nombre}</div>
      </div>
      <div style={{ transform: "skewX(8deg)", fontFamily: TITULO, fontSize: fs, color: "#fff", lineHeight: 1.05, fontVariantNumeric: "tabular-nums", textShadow: "0 6px 0 rgba(0,0,0,0.35)" }}>
        <Contador valor={eq.v} local={local} t0={t0 + 0.15} />
        <span style={{ color: AMARILLO }}>-</span>
        <Contador valor={eq.d} local={local} t0={t0 + 0.15} />
      </div>
    </div>
  );
};

export const Chip: React.FC<{ local: number; t0: number; children: React.ReactNode; color?: string; fondo?: string; tam?: number }> = ({
  local,
  t0,
  children,
  color = "#111",
  fondo = AMARILLO,
  tam = 46,
}) => {
  const e = useEntrada(local, t0);
  return (
    <div
      style={{
        transform: `scale(${0.6 + 0.4 * e}) rotate(${(1 - e) * -6}deg)`,
        opacity: Math.min(1, e * 2),
        background: fondo,
        color,
        fontFamily: TEXTO,
        fontWeight: 900,
        fontSize: tam,
        padding: "10px 28px",
        borderRadius: 14,
        letterSpacing: 1,
        textTransform: "uppercase",
        boxShadow: "0 12px 40px rgba(0,0,0,0.45)",
        display: "inline-block",
      }}
    >
      {children}
    </div>
  );
};

export const Vs: React.FC<{ local: number; t0: number }> = ({ local, t0 }) => {
  const e = useEntrada(local, t0);
  return (
    <div
      style={{
        fontFamily: TITULO,
        fontSize: 90,
        color: AMARILLO,
        transform: `scale(${e * 1.0 + 0.001}) rotate(${(1 - e) * 90}deg)`,
        textShadow: "0 0 30px rgba(255,212,0,0.7)",
        margin: "-12px 0",
        zIndex: 2,
      }}
    >
      VS
    </div>
  );
};

/** Lista de condiciones con casillas que se marcan como "pendiente". */
export const Condicion: React.FC<{ local: number; t0: number; texto: string; icono?: string; color?: string }> = ({ local, t0, texto, icono = "1", color = AMARILLO }) => {
  const e = useEntrada(local, t0);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 22,
        background: "rgba(5,8,16,0.82)",
        border: `3px solid ${color}`,
        borderRadius: 18,
        padding: "16px 28px",
        transform: `translateY(${(1 - e) * 60}px)`,
        opacity: e,
        width: 820,
        backdropFilter: "blur(6px)",
      }}
    >
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          background: color,
          color: "#000",
          fontFamily: TITULO,
          fontSize: 40,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {icono}
      </div>
      <div style={{ fontFamily: TEXTO, fontWeight: 800, fontSize: 48, color: "#fff", textTransform: "uppercase", lineHeight: 1.05 }}>{texto}</div>
    </div>
  );
};

/** Barra de probabilidad animada. */
export const BarraProb: React.FC<{ local: number; t0: number; valor: number; etiqueta: string; color: string }> = ({ local, t0, valor, etiqueta, color }) => {
  const k = interpolate(local, [t0, t0 + 1.1], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 10 }}>
      <div style={{ width: 200, fontFamily: TEXTO, fontWeight: 800, fontSize: 40, color: "rgba(255,255,255,0.85)", textTransform: "uppercase" }}>{etiqueta}</div>
      <div style={{ flex: 1, height: 46, background: "rgba(255,255,255,0.1)", borderRadius: 10, overflow: "hidden" }}>
        <div
          style={{
            width: `${valor * k}%`,
            minWidth: k > 0 ? 8 : 0,
            height: "100%",
            background: `linear-gradient(90deg, ${color}, ${color}cc)`,
            boxShadow: `0 0 24px ${color}`,
            borderRadius: 10,
          }}
        />
      </div>
      <div style={{ width: 150, textAlign: "right", fontFamily: TITULO, fontSize: 64, color: valor >= 30 ? AMARILLO : "#fff", fontVariantNumeric: "tabular-nums" }}>
        {Math.round(valor * k)}%
      </div>
    </div>
  );
};
