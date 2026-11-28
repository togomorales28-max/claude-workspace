import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const SERIF = "Cormorant Garamond";
export const SANS = "Montserrat";

const FONTS = [
  {
    family: SERIF,
    file: "cormorant-garamond-latin-500-normal.woff2",
    weight: "500",
    style: "normal",
  },
  {
    family: SERIF,
    file: "cormorant-garamond-latin-600-normal.woff2",
    weight: "600",
    style: "normal",
  },
  {
    family: SERIF,
    file: "cormorant-garamond-latin-700-normal.woff2",
    weight: "700",
    style: "normal",
  },
  {
    family: SERIF,
    file: "cormorant-garamond-latin-500-italic.woff2",
    weight: "500",
    style: "italic",
  },
  {
    family: SERIF,
    file: "cormorant-garamond-latin-600-italic.woff2",
    weight: "600",
    style: "italic",
  },
  {
    family: SANS,
    file: "montserrat-latin-600-normal.woff2",
    weight: "600",
    style: "normal",
  },
] as const;

export const fontsReady = Promise.all(
  FONTS.map((f) =>
    loadFont({
      family: f.family,
      url: staticFile(`despedida/fonts/${f.file}`),
      weight: f.weight,
      style: f.style,
    }),
  ),
);

export const C = {
  black: "#020308",
  night: "#060b1a",
  navy: "#0c1630",
  dusk: "#1b2147",
  gold: "#e3b664",
  goldLight: "#f8e2a8",
  goldDeep: "#a9772f",
  ember: "#ff9a4d",
  rose: "#e8846f",
  cream: "#f6ecd8",
};

export const GOLD_GRADIENT = `linear-gradient(180deg, ${C.goldLight} 0%, ${C.gold} 48%, ${C.goldDeep} 100%)`;
