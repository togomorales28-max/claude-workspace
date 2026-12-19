import captions from "../data/captions.json";

type W = { t: string; s: number };
const clean = (x: string) => x.replace(/[¿?¡!.,…]/g, "").toLowerCase();

/** Segundo exacto en que la narración dice `word` dentro de la escena `scene`.
 *  Las animaciones clave se enganchan a la voz: si cambia la locución, todo se resincroniza solo. */
export const cue = (scene: string, word: string, nth = 0): number => {
  const words: W[] = (captions.blocks as { scene: string; words: W[] }[]).filter((b) => b.scene === scene).flatMap((b) => b.words);
  const hits = words.filter((w) => clean(w.t) === clean(word));
  if (!hits[nth]) throw new Error(`cue no encontrado: ${scene} "${word}"`);
  return hits[nth].s;
};
