/**
 * Single source of truth for timing (30 fps, 60 s). Scenes, music cues,
 * ambience and SFX all read from here.
 */
export const FPS = 30;
export const TOTAL_FRAMES = 1800;
export const XFADE = 24; // soft cross-dissolve between scenes

export const SCENES = {
  intro: { from: 0, dur: 240 },
  recuerdos: { from: 240, dur: 360 },
  nombres: { from: 600, dur: 360 },
  mensaje: { from: 960, dur: 480 },
  final: { from: 1440, dur: 360 },
} as const;

/** Scene 2: five film vignettes, each with its own label. */
export const VIGNETTES = [
  { key: "compartidos", label: "Momentos compartidos", from: 0 },
  { key: "risas", label: "Risas", from: 72 },
  { key: "aventuras", label: "Aventuras", from: 144 },
  { key: "conversaciones", label: "Conversaciones", from: 216 },
  { key: "recuerdos", label: "Recuerdos inolvidables", from: 288 },
] as const;
export const VIGNETTE_DUR = 72;

/** Scene 3 beats (relative to the scene). */
export const NOMBRES = { ruben: 14, katy: 94, together: 168 };

/** Scene 5 beats (relative to the scene). */
export const FINAL = { names: 6, fadeToBlack: 318 };

export type SfxName = "shimmer" | "whoosh" | "boom" | "projector" | "chime";
export type SfxEvent = { name: SfxName; frame: number; volume?: number };

export const SFX_EVENTS: SfxEvent[] = [
  { name: "chime", frame: 30, volume: 0.35 },
  { name: "whoosh", frame: SCENES.recuerdos.from - 10, volume: 0.35 },
  { name: "projector", frame: SCENES.recuerdos.from, volume: 0.22 },
  ...VIGNETTES.slice(1).map(
    (v): SfxEvent => ({
      name: "whoosh",
      frame: SCENES.recuerdos.from + v.from - 6,
      volume: 0.16,
    }),
  ),
  { name: "whoosh", frame: SCENES.nombres.from - 10, volume: 0.35 },
  { name: "shimmer", frame: SCENES.nombres.from + NOMBRES.ruben, volume: 0.45 },
  { name: "shimmer", frame: SCENES.nombres.from + NOMBRES.katy, volume: 0.45 },
  { name: "chime", frame: SCENES.nombres.from + NOMBRES.together, volume: 0.5 },
  { name: "whoosh", frame: SCENES.mensaje.from - 12, volume: 0.3 },
  { name: "boom", frame: SCENES.final.from, volume: 0.55 },
  { name: "shimmer", frame: SCENES.final.from + FINAL.names, volume: 0.5 },
];
