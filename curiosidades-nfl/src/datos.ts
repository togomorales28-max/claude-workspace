// Datos verificados el 19 de diciembre de 2026 (antes de la jornada del domingo 20).
// Récords: marcadores de CBS Sports / previas de la semana 15.
// Escenarios: NFL.com, NBC Sports (PFT), Fox Sports.
// Probabilidades de división: NFL.com "NFL postseason probabilities: How Week 15 can impact AFC, NFC
// playoff pictures" (modelo de NFL Next Gen Stats), previas a la jornada.
import tl from "./timeline.json";

export type Equipo = {
  ciudad: string;
  nombre: string;
  abrev: string;
  v: number;
  d: number;
  c1: string; // color principal
  c2: string; // secundario
  mascara: string;
};

export const EQ: Record<string, Equipo> = {
  JAX: { ciudad: "Jacksonville", nombre: "Jaguars", abrev: "JAX", v: 9, d: 4, c1: "#006778", c2: "#D7A22A", mascara: "#101820" },
  HOU: { ciudad: "Houston", nombre: "Texans", abrev: "HOU", v: 5, d: 8, c1: "#03202F", c2: "#A71930", mascara: "#03202F" },
  DEN: { ciudad: "Denver", nombre: "Broncos", abrev: "DEN", v: 10, d: 3, c1: "#FB4F14", c2: "#002244", mascara: "#002244" },
  LV: { ciudad: "Las Vegas", nombre: "Raiders", abrev: "LV", v: 5, d: 8, c1: "#A5ACAF", c2: "#000000", mascara: "#111111" },
  MIA: { ciudad: "Miami", nombre: "Dolphins", abrev: "MIA", v: 1, d: 12, c1: "#008E97", c2: "#FC4C02", mascara: "#e9eef0" },
  GB: { ciudad: "Green Bay", nombre: "Packers", abrev: "GB", v: 7, d: 6, c1: "#203731", c2: "#FFB612", mascara: "#203731" },
  DET: { ciudad: "Detroit", nombre: "Lions", abrev: "DET", v: 10, d: 3, c1: "#0076B6", c2: "#B0B7BC", mascara: "#0b2238" },
  MIN: { ciudad: "Minnesota", nombre: "Vikings", abrev: "MIN", v: 10, d: 3, c1: "#4F2683", c2: "#FFC62F", mascara: "#4F2683" },
};

export const PROB = {
  DET: { victoria: 40, derrota: 5 },
  MIN: { victoria: 53, derrota: 8 },
};

export const AMARILLO = "#FFD400";
export const FONDO = "#04060c";

export const TL = tl;
export const escena = (id: number) => tl.escenas.find((e) => e.id === id)!;

/** Segundo en que se dice una palabra (primera coincidencia a partir de `desde`). */
export const tPalabra = (palabra: string, desde = 0, frase?: number): number => {
  const p = palabra.toLowerCase();
  const w = tl.palabras.find(
    (x) => x.ini >= desde && (frase === undefined || x.frase === frase) && x.w.toLowerCase().replace(/[^\wñáéíóú]/g, "").startsWith(p),
  );
  return w ? w.ini : desde;
};
export const frase = (n: number) => tl.frases[n - 1];
