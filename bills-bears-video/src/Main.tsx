import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile } from "remotion";
import { fontCss } from "./lib/theme";
import { useTime } from "./lib/time";
import { Captions } from "./overlays/Captions";
import { FilmLook } from "./overlays/FilmLook";
import { Transitions } from "./overlays/Transitions";
import { S1Intro } from "./scenes/S1Intro";
import { S2Map } from "./scenes/S2Map";
import { S3Bear } from "./scenes/S3Bear";
import { S4Bison } from "./scenes/S4Bison";
import { S5Bracket } from "./scenes/S5Bracket";
import { S6Clash } from "./scenes/S6Clash";
import { S7Freeze } from "./scenes/S7Freeze";

/** Espera a que las tipografías estén cargadas antes de capturar cada fotograma. */
const useFonts = () => {
  const [h] = useState(() => delayRender("fonts"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const s = document.createElement("style"); s.innerHTML = fontCss; document.head.appendChild(s);
    Promise.all([document.fonts.load("100px Bebas"), document.fonts.load("italic 800 100px 'Barlow Condensed'"), document.fonts.load("700 100px 'Barlow Condensed'"), document.fonts.load("500 100px 'Barlow Condensed'")])
      .then(() => { setReady(true); continueRender(h); });
  }, [h]);
  return ready;
};

export const Main: React.FC = () => {
  const ready = useFonts();
  const t = useTime();
  // Las escenas (y sus texturas con texto) se montan cuando las tipografías ya están listas
  if (!ready) return <AbsoluteFill style={{ background: "#020306" }} />;
  return (
    <AbsoluteFill style={{ background: "#020306" }}>
      {t < 4 && <S1Intro />}
      {t >= 4 && t < 10 && <S2Map />}
      {t >= 10 && t < 18 && <S3Bear />}
      {t >= 18 && t < 28 && <S4Bison />}
      {t >= 28 && t < 36 && <S5Bracket />}
      {t >= 36 && t < 44 && <S6Clash />}
      {t >= 44 && <S7Freeze />}
      <FilmLook />
      <Transitions />
      <Captions />
      <Audio src={staticFile("audio/mix.wav")} />
    </AbsoluteFill>
  );
};
