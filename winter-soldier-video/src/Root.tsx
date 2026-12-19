import React from "react";
import { Composition } from "remotion";
import { Main } from "./Main";
import { FPS, DURATION_S } from "./lib/time";

export const Root: React.FC = () => (
  <Composition id="Main" component={Main} durationInFrames={FPS * DURATION_S} fps={FPS} width={1080} height={1920} />
);
