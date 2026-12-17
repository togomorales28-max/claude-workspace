// Master timing for the spot, in seconds. Every layer reads from here so that
// picture and score (scripts/generate-music.py) stay locked together.
export const FPS = 60;
export const DURATION_S = 20;

export const T = {
  gatherStart: 0,
  sphereFormed: 4.2,
  morphStart: 5,
  networkFormed: 7.6,
  headlineIn: 10,
  headlineOut: 14.35,
  collapseStart: 15,
  flash: 16,
  logoIn: 16.15,
  fadeOut: 19.25,
  end: 20,
} as const;

export const PALETTE = {
  ink: "#03050A",
  deep: "#071622",
  ice: "#E6F1FF",
  cyan: "#56D6FF",
  amber: "#FFB25E",
} as const;
