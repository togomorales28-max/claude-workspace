import { staticFile } from "remotion";

export const C = {
  bufBlue: "#0A4BFF",      // azul eléctrico
  bufBlueDeep: "#00338D",
  bufRed: "#E3122B",
  chiNavy: "#0B162A",
  chiNavyLight: "#1B2C4F",
  chiOrange: "#FF5A0F",
  yellow: "#FFD60A",
  white: "#F5F7FA",
  ink: "#05070C",
  navy: "#0A1730",
  deep: "#050B18",
  silver: "#C9D3DE",
  ice: "#BFE6FF",
  iceGlow: "#7CC8FF",
  red: "#D50A0A",
  orange: "#FF6A13",
};

export const FONT_DISPLAY = "Bebas";
export const FONT_COND = "Barlow Condensed";

export const fontCss = `
@font-face { font-family: 'Bebas'; src: url('${staticFile("fonts/BebasNeue-Regular.ttf")}'); }
@font-face { font-family: 'Barlow Condensed'; font-weight: 500; src: url('${staticFile("fonts/BarlowCondensed-Medium.ttf")}'); }
@font-face { font-family: 'Barlow Condensed'; font-weight: 700; src: url('${staticFile("fonts/BarlowCondensed-Bold.ttf")}'); }
@font-face { font-family: 'Barlow Condensed'; font-weight: 800; font-style: italic; src: url('${staticFile("fonts/BarlowCondensed-ExtraBold.ttf")}'); }
`;
