import React from "react";
import { Audio } from "@remotion/media";
import { Sequence, interpolate, staticFile } from "remotion";
import { LINES, VOICE_TAKES } from "../narration";
import { SCENES, SFX_EVENTS, TOTAL_FRAMES } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const VOICED = LINES.filter((l) => VOICE_TAKES[l.id]);

/** Distance in frames to the nearest spoken line (0 while speaking). */
const distToVoice = (f: number) =>
  Math.min(
    ...VOICED.map((l) => {
      const b = l.start + VOICE_TAKES[l.id];
      return f < l.start ? l.start - f : f > b ? f - b : 0;
    }),
    999,
  );

/** Music swells in the gaps and sits under the voice (~-7 dB). */
const musicVolume = (f: number) => {
  const fade = interpolate(
    f,
    [0, 15, TOTAL_FRAMES - 50, TOTAL_FRAMES],
    [0, 1, 1, 0],
    clamp,
  );
  const duck = VOICED.length
    ? interpolate(distToVoice(f), [0, 14], [0.45, 1], clamp)
    : 1;
  return 0.85 * fade * duck;
};

/** Ambience: present in the dark intro and the open-air sunset. */
const ambienceVolume = (f: number) =>
  interpolate(
    f,
    [
      0,
      30,
      SCENES.recuerdos.from,
      SCENES.recuerdos.from + 30,
      SCENES.mensaje.from - 30,
      SCENES.mensaje.from,
      TOTAL_FRAMES - 60,
      TOTAL_FRAMES,
    ],
    [0, 0.35, 0.35, 0.08, 0.08, 0.4, 0.4, 0],
    clamp,
  );

export const Soundtrack: React.FC = () => (
  <>
    <Audio
      name="Música"
      src={staticFile("despedida/audio/musica/despedida.wav")}
      volume={musicVolume}
    />
    <Audio
      name="Ambiente"
      src={staticFile("despedida/audio/sfx/ambiente.wav")}
      volume={ambienceVolume}
    />
    {SFX_EVENTS.map((e, i) => (
      <Sequence
        key={i}
        name={`SFX ${e.name}`}
        from={Math.max(0, e.frame)}
        durationInFrames={e.name === "projector" ? 360 : 150}
        layout="none"
      >
        <Audio
          src={staticFile(`despedida/audio/sfx/${e.name}.wav`)}
          volume={e.volume ?? 0.5}
        />
      </Sequence>
    ))}
    {VOICED.map((l) => (
      <Sequence
        key={l.id}
        name={`Voz ${l.id}`}
        from={l.start}
        durationInFrames={VOICE_TAKES[l.id]}
        layout="none"
      >
        <Audio src={staticFile(`despedida/audio/voz/${l.id}.wav`)} volume={1} />
      </Sequence>
    ))}
  </>
);
