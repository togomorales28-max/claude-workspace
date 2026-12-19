import { Composition } from "remotion";
import { Video } from "./Video";
import tl from "./timeline.json";

export const FPS = 60;
export const RemotionRoot: React.FC = () => (
  <Composition
    id="NFLSemana15"
    component={Video}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={Math.ceil(tl.duracion * FPS)}
  />
);
