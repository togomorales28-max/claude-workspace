import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, Sequence, staticFile, useVideoConfig } from "remotion";
import { Backdrop, LensFinish } from "./scenes/Atmosphere";
import { Headline } from "./scenes/Headline";
import { Logo } from "./scenes/Logo";
import { ParticleField } from "./scenes/ParticleField";
import { DURATION_S, FPS } from "./timeline";

export const NexoraComposition = () => {
  return (
    <Composition
      id="Nexora"
      component={Nexora}
      durationInFrames={DURATION_S * FPS}
      fps={FPS}
      width={1080}
      height={1920}
    />
  );
};

export const Nexora: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Backdrop />
      <ParticleField />
      <Sequence name="Headline" from={10 * fps} durationInFrames={5.3 * fps}>
        <Headline />
      </Sequence>
      <Sequence name="Logo" from={15.5 * fps} durationInFrames={4.5 * fps}>
        <Logo />
      </Sequence>
      <LensFinish />
      <Audio name="Score" src={staticFile("music.wav")} />
    </AbsoluteFill>
  );
};
