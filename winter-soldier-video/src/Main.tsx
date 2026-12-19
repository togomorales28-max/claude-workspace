import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile } from "remotion";
import { fontCss } from "./lib/theme";
import { useTime } from "./lib/time";
import { Captions } from "./overlays/Captions";
import { FilmLook } from "./overlays/FilmLook";
import { Transitions } from "./overlays/Transitions";
import { S1Storm } from "./scenes/S1Storm";
import { S2Buffalo } from "./scenes/S2Buffalo";
import { S3Arm } from "./scenes/S3Arm";
import { S4Archive } from "./scenes/S4Archive";
import { S5Playboard } from "./scenes/S5Playboard";
import { S6Record } from "./scenes/S6Record";
import { S7Wake } from "./scenes/S7Wake";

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
  if (!ready) return <AbsoluteFill style={{ background: "#03070f" }} />;
  return (
    <AbsoluteFill style={{ background: "#03070f" }}>
      {t < 6 && <S1Storm />}
      {t >= 6 && t < 16.5 && <S2Buffalo />}
      {t >= 16.5 && t < 26.6 && <S3Arm />}
      {t >= 26.6 && t < 37.2 && <S4Archive />}
      {t >= 37.2 && t < 50.6 && <S5Playboard />}
      {t >= 50.6 && t < 60 && <S6Record />}
      {t >= 60 && <S7Wake />}
      <FilmLook />
      <Transitions />
      <Captions />
      <Audio src={staticFile("audio/mix.wav")} />
    </AbsoluteFill>
  );
};
