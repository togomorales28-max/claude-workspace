import narration from "./data/narration.json";
import voiceManifest from "./data/voice-manifest.json";
import voiceTiming from "./data/voice-timing.json";

const VOICE = voiceManifest.files as Record<
  string,
  { durationInFrames: number }
>;
/** Per-line speech segments (frames relative to the line start). */
const TIMING = voiceTiming.lines as unknown as Record<
  string,
  { segments: [number, number][] }
>;

export type NarrationLine = {
  id: string;
  scene: string;
  start: number;
  end: number;
  /**
   * Caption + voice text. Markup:
   *   *word*  highlighted keyword
   *   /  //   short / long spoken pause (also a caption break)
   *   |       caption break only
   */
  text: string;
  emocion?: string;
  onScreen?: boolean;
};

export type CaptionWord = { text: string; em: boolean; seg: number };
export type CaptionChunk = {
  lineId: string;
  start: number;
  end: number;
  words: CaptionWord[];
};

/** Narration text without caption / pause markup. */
export const plainText = (text: string) =>
  text.replace(/\s(\|{1}|\/{1,2})\s/g, " ").replace(/\*/g, "");

export const LINES = narration.lines as NarrationLine[];

const MAX_WORDS = 4;

/** Phrase-aware split of one group into balanced chunks of <= MAX_WORDS. */
const splitGroup = (words: CaptionWord[]): CaptionWord[][] => {
  const phrases: CaptionWord[][] = [[]];
  words.forEach((w, i) => {
    phrases[phrases.length - 1].push(w);
    if (/[.,:;?!…]$/.test(w.text) && i < words.length - 1) phrases.push([]);
  });
  // Merge one-word phrases into a neighbour so no chunk is a lonely word.
  for (let i = phrases.length - 1; i >= 0; i--) {
    if (phrases[i].length === 1 && phrases.length > 1) {
      const j = i > 0 ? i - 1 : i + 1;
      if (phrases[j].length < MAX_WORDS) {
        phrases[j] =
          j < i
            ? [...phrases[j], ...phrases[i]]
            : [...phrases[i], ...phrases[j]];
        phrases.splice(i, 1);
      }
    }
  }
  return phrases.flatMap((p) => {
    const n = Math.ceil(p.length / MAX_WORDS);
    const size = Math.ceil(p.length / n);
    return Array.from({ length: n }, (_, k) =>
      p.slice(k * size, (k + 1) * size),
    ).filter((g) => g.length);
  });
};

/** Split a narration line into short TikTok-style chunks, timed to the voice. */
export const chunkLine = (line: NarrationLine): CaptionChunk[] => {
  const words: CaptionWord[] = [];
  const breaks = new Set<number>();
  let em = false;
  let seg = 0;
  for (const raw of line.text.split(/\s+/)) {
    if (raw === "|" || raw === "/" || raw === "//") {
      breaks.add(words.length);
      if (raw !== "|") seg++;
      continue;
    }
    // A word can open and/or close emphasis: *jaque mate* spans 2 words.
    const opens =
      raw.startsWith("*") || raw.startsWith("¡*") || raw.startsWith("¿*");
    const stars = (raw.match(/\*/g) ?? []).length;
    words.push({ text: raw.replace(/\*/g, ""), em: em || opens, seg });
    if (stars % 2 === 1) em = !em;
  }

  const manual: CaptionWord[][] = [];
  words.forEach((w, i) => {
    if (i === 0 || breaks.has(i)) manual.push([]);
    manual[manual.length - 1].push(w);
  });
  const groups = manual.flatMap(splitGroup);
  const weight = (g: CaptionWord[]) =>
    g.reduce((n, w) => n + w.text.length + 2, 0);

  // Start offset (frames from line start) of every chunk.
  const timing = TIMING[line.id]?.segments;
  const starts: number[] = [];
  let speechEnd: number;
  if (timing && timing.length === seg + 1) {
    // Distribute chunks inside the real spoken segments (pauses included).
    timing.forEach(([a, b], s) => {
      const inSeg = groups.filter((g) => g[0].seg === s);
      const tot = inSeg.reduce((n, g) => n + weight(g), 0);
      let t = a;
      inSeg.forEach((g) => {
        starts.push(t);
        t += (weight(g) / tot) * (b - a);
      });
    });
    speechEnd = timing[timing.length - 1][1];
  } else {
    const spoken = VOICE[line.id]?.durationInFrames;
    const span = spoken
      ? Math.min(spoken, line.end - line.start)
      : line.end - line.start;
    const total = groups.reduce((n, g) => n + weight(g), 0);
    let t = 0;
    groups.forEach((g) => {
      starts.push(t);
      t += (weight(g) / total) * span;
    });
    speechEnd = span;
  }

  return groups.map((g, i) => {
    const isLast = i === groups.length - 1;
    const end = isLast
      ? Math.max(line.start + speechEnd, line.end)
      : line.start + starts[i + 1];
    return {
      lineId: line.id,
      start: Math.round(line.start + starts[i]),
      end: Math.round(end),
      words: g,
    };
  });
};

export const CAPTION_CHUNKS: CaptionChunk[] = LINES.filter(
  (l) => !l.onScreen,
).flatMap(chunkLine);
