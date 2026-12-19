import { Composition } from "remotion";
import { Video } from "./Video";
import { Prueba } from "./Prueba";
import tl from "./timeline.json";

export const FPS = 60;
export const RemotionRoot: React.FC = () => (
  <>
  <Composition id="Prueba" component={Prueba as React.FC<any>} width={1080} height={1080} fps={60} durationInFrames={600} defaultProps={{ quien: "jaguar", vista: 0 }} />
  <Composition
    id="NFLSemana15"
    component={Video}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={Math.ceil(tl.duracion * FPS)}
  />
  </>
);
