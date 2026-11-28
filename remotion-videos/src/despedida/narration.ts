import narration from "./data/narration.json";
import voiceTiming from "./data/voice-timing.json";

export type Line = {
  id: string;
  scene: string;
  start: number;
  end: number;
  emocion: string;
  display: "center" | "lower" | "none";
  /** *word* keyword · " / " short pause · " // " long pause · " | " subtitle break */
  text: string;
};

export type TimedWord = {
  text: string;
  em: boolean;
  start: number;
  phrase: number;
};
export type Phrase = { words: TimedWord[]; start: number; end: number };

export const LINES = narration.lines as Line[];

const TIMING = voiceTiming.lines as unknown as Record<
  string,
  { segments: [number, number][] }
>;

/** The recorded/generated voice takes that exist (id -> duration in frames). */
export const VOICE_TAKES: Record<string, number> = Object.fromEntries(
  Object.entries(TIMING).map(([id, t]) => [
    id,
    Math.ceil(t.segments[t.segments.length - 1][1]) + 2,
  ]),
);

export const plainText = (text: string) =>
  text.replace(/\s(\||\/{1,2})\s/g, " ").replace(/\*/g, "");

/**
 * Words with the absolute frame at which each one is spoken.
 * Uses the voice segments (pauses included) when available; otherwise the
 * line's start/end. Phrases are the subtitle units (split at / // |).
 */
export const timeLine = (
  line: Line,
): { words: TimedWord[]; phrases: Phrase[] } => {
  const raw: { text: string; em: boolean; seg: number; phrase: number }[] = [];
  let em = false;
  let seg = 0;
  let phrase = 0;
  for (const tok of line.text.split(/\s+/)) {
    if (tok === "/" || tok === "//") {
      seg++;
      phrase++;
      continue;
    }
    if (tok === "|") {
      phrase++;
      continue;
    }
    const opens = /^[¡¿]?\*/.test(tok);
    const stars = (tok.match(/\*/g) ?? []).length;
    raw.push({ text: tok.replace(/\*/g, ""), em: em || opens, seg, phrase });
    if (stars % 2 === 1) em = !em;
  }

  const timing = TIMING[line.id]?.segments;
  const segs: [number, number][] =
    timing && timing.length === seg + 1
      ? timing
      : Array.from({ length: seg + 1 }, (_, i) => {
          const span = (line.end - line.start) / (seg + 1);
          return [i * span, (i + 1) * span * 0.92];
        });

  const words: TimedWord[] = [];
  segs.forEach(([a, b], s) => {
    const inSeg = raw.filter((w) => w.seg === s);
    const total = inSeg.reduce((n, w) => n + w.text.length + 1, 0);
    let t = a;
    inSeg.forEach((w) => {
      words.push({
        text: w.text,
        em: w.em,
        start: line.start + t,
        phrase: w.phrase,
      });
      t += ((w.text.length + 1) / total) * (b - a);
    });
  });

  const phrases: Phrase[] = [];
  words.forEach((w) => {
    if (!phrases[w.phrase])
      phrases[w.phrase] = { words: [], start: w.start, end: 0 };
    phrases[w.phrase].words.push(w);
  });
  const lastSpoken = line.start + segs[segs.length - 1][1];
  phrases.forEach((p, i) => {
    p.end =
      i < phrases.length - 1
        ? phrases[i + 1].start
        : Math.max(lastSpoken + 12, line.end);
  });
  return { words, phrases: phrases.filter(Boolean) };
};

export const lineById = (id: string) => {
  const l = LINES.find((x) => x.id === id);
  if (!l) throw new Error(`Unknown narration line ${id}`);
  return l;
};
