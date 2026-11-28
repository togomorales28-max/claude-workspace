import React from "react";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Grain, Vignette } from "./components/Cinematic";
import { Landscape, cameraPullBack } from "./components/Landscape";
import { Soundtrack } from "./components/Soundtrack";
import { Final, Intro, Mensaje, Nombres, Recuerdos } from "./scenes/Scenes";
import { SCENES, XFADE } from "./timeline";
import { fontsReady } from "./theme";

void fontsReady;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Soft cross-dissolve wrapper with a slight scale "breath". */
const Dissolve: React.FC<{
  children: React.ReactNode;
  inFrames?: number;
  outFrames?: number;
}> = ({ children, inFrames = XFADE, outFrames = XFADE }) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const i = inFrames
    ? interpolate(f, [0, inFrames], [0, 1], {
        ...clamp,
        easing: Easing.inOut(Easing.sin),
      })
    : 1;
  const o = outFrames
    ? interpolate(f, [durationInFrames - outFrames, durationInFrames], [1, 0], {
        ...clamp,
        easing: Easing.inOut(Easing.sin),
      })
    : 1;
  return (
    <AbsoluteFill
      style={{ opacity: i * o, transform: `scale(${1.02 - 0.02 * i})` }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** Sunset → twilight background shared by scenes 4 and 5 (one continuous camera move). */
const SunsetLayer: React.FC = () => {
  const f = useCurrentFrame();
  const start = SCENES.mensaje.from - XFADE;
  const total = 1800 - start;
  const g = start + f;
  const dusk = interpolate(
    g,
    [SCENES.mensaje.from, SCENES.final.from, 1770],
    [0, 0.3, 1],
    clamp,
  );
  return <Landscape frame={f} dusk={dusk} zoom={cameraPullBack(f, total)} />;
};

/** "Rubén & Katy" — a 60 s farewell (1080x1920, 30 fps). */
export const Despedida: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <Sequence
      name="Fondo · atardecer"
      from={SCENES.mensaje.from - XFADE}
      durationInFrames={1800 - SCENES.mensaje.from + XFADE}
    >
      <Dissolve outFrames={0}>
        <SunsetLayer />
      </Dissolve>
    </Sequence>

    <Sequence
      name="1 · Introducción"
      from={SCENES.intro.from}
      durationInFrames={SCENES.intro.dur + XFADE}
    >
      <Dissolve inFrames={0}>
        <Intro />
      </Dissolve>
    </Sequence>
    <Sequence
      name="2 · Los recuerdos"
      from={SCENES.recuerdos.from}
      durationInFrames={SCENES.recuerdos.dur + XFADE}
    >
      <Dissolve>
        <Recuerdos />
      </Dissolve>
    </Sequence>
    <Sequence
      name="3 · Los protagonistas"
      from={SCENES.nombres.from}
      durationInFrames={SCENES.nombres.dur}
    >
      <Dissolve outFrames={XFADE}>
        <Nombres />
      </Dissolve>
    </Sequence>
    <Sequence
      name="4 · El mensaje"
      from={SCENES.mensaje.from}
      durationInFrames={SCENES.mensaje.dur + XFADE}
    >
      <Dissolve>
        <Mensaje />
      </Dissolve>
    </Sequence>
    <Sequence
      name="5 · Despedida final"
      from={SCENES.final.from}
      durationInFrames={SCENES.final.dur}
    >
      <Dissolve outFrames={0}>
        <Final />
      </Dissolve>
    </Sequence>

    <Vignette strength={0.65} />
    <Grain opacity={0.08} />
    <Soundtrack />
  </AbsoluteFill>
);
