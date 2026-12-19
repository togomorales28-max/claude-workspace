import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";

/** Grano de película animado + viñeta + aberración ligera: acabado de documental premium. */
export const FilmLook: React.FC = () => {
  const f = useCurrentFrame();
  const ox = (f * 137) % 512, oy = (f * 271) % 512;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 60% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)" }} />
      <AbsoluteFill style={{ backgroundImage: `url(${staticFile("fx/grain.png")})`, backgroundPosition: `${ox}px ${oy}px`, opacity: 0.09, mixBlendMode: "overlay" }} />
    </AbsoluteFill>
  );
};
void Img;
