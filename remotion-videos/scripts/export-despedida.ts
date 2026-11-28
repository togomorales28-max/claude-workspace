/**
 * Writes the farewell video's subtitles and narration script from
 * src/despedida/data/narration.json (+ voice timing).
 *
 *   npm run despedida:subtitulos
 *
 * Output (entregables/despedida/):
 *   subtitulos.srt        one cue per spoken phrase, timed to the voice
 *   guion-narracion.md    narration script with timing, emotion and pauses
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { LINES, plainText, timeLine } from "../src/despedida/narration";
import { FPS, SCENES } from "../src/despedida/timeline";

const OUT = join(__dirname, "..", "entregables", "despedida");
mkdirSync(OUT, { recursive: true });

const ts = (frame: number) => {
  const ms = Math.max(0, Math.round((frame / FPS) * 1000));
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor((ms % 3600000) / 60000))}:${p(Math.floor((ms % 60000) / 1000))},${p(ms % 1000, 3)}`;
};
const sec = (frame: number) => (frame / FPS).toFixed(1).replace(".", ",");

const cues = LINES.flatMap((l) =>
  timeLine(l).phrases.map((p) => ({
    start: p.start,
    end: p.end,
    text: p.words.map((w) => w.text).join(" "),
  })),
);
writeFileSync(
  join(OUT, "subtitulos.srt"),
  cues
    .map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.text}\n`)
    .join("\n"),
);

const TITLES: Record<string, string> = {
  intro: "Escena 1 — Introducción",
  recuerdos: "Escena 2 — Los recuerdos",
  nombres: "Escena 3 — Los protagonistas",
  mensaje: "Escena 4 — El mensaje",
  final: "Escena 5 — Despedida final",
};

let md = `# Guion de narración — Despedida para Rubén y Katy

Video vertical 1080×1920 · 30 fps · 60 s · español latino.

**Dirección de voz:** cálida, pausada y sincera, como quien habla mirando a los ojos.
Sin dramatizar de más: la emoción está en las pausas. Las palabras en **negrita**
se dicen con un poco más de intención. _(pausa)_ ≈ 0,3 s · _(pausa larga)_ ≈ 0,6 s.

`;
for (const [key, title] of Object.entries(TITLES)) {
  const sc = SCENES[key as keyof typeof SCENES];
  md += `## ${title} (${sec(sc.from)}–${sec(sc.from + sc.dur)} s)\n\n| Archivo | Inicio | Emoción | Texto |\n|---|---|---|---|\n`;
  for (const l of LINES.filter((x) => x.scene === key)) {
    const text = l.text
      .replace(/\s\|\s/g, " ")
      .replace(/\s\/\/\s/g, " _(pausa larga)_ ")
      .replace(/\s\/\s/g, " _(pausa)_ ")
      .replace(/\*([^*]+)\*/g, "**$1**");
    md += `| \`${l.id}\` | ${sec(l.start)} s | ${l.emocion} | ${text} |\n`;
  }
  md += "\n";
}
md += `## Texto corrido\n\n${LINES.map((l) => plainText(l.text)).join("\n")}\n`;
writeFileSync(join(OUT, "guion-narracion.md"), md);
console.log(`Escrito en ${OUT}: subtitulos.srt, guion-narracion.md`);
