import { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { PALETTE, T } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Deep background: ink base, a breathing volumetric glow and a top light shaft. */
export const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.ink }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 70% 45% at 50% 48%, ${PALETTE.deep} 0%, rgba(7,22,34,0.35) 45%, rgba(3,5,10,0) 75%)`,
          opacity: interpolate(t, [0, 4, 9, 15, 16, 20], [0.25, 0.8, 1, 0.75, 0.2, 0.55], clamp),
          scale: interpolate(t, [0, 20], [1.15, 1], clamp),
        }}
      />
      {/* volumetric shaft from above, very low key */}
      <AbsoluteFill
        style={{
          background:
            "conic-gradient(from 180deg at 50% -8%, rgba(0,0,0,0) 0deg, rgba(0,0,0,0) 166deg, rgba(120,200,255,0.07) 176deg, rgba(160,220,255,0.11) 180deg, rgba(120,200,255,0.07) 184deg, rgba(0,0,0,0) 194deg)",
          filter: "blur(30px)",
          opacity: interpolate(t, [0.5, 4, 10, 14.8, 15.6], [0, 0.9, 0.6, 0.5, 0], clamp),
          rotate: `${interpolate(t, [0, 16], [-4, 5], clamp)}deg`,
        }}
      />
    </AbsoluteFill>
  );
};

/** Lens finishing: vignette, very fine film grain, letterbox-free cinematic grade. */
export const LensFinish: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const ref = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(c.width, c.height);
    const d = img.data;
    let s = Math.floor(random(`grain-${frame}`) * 2 ** 31) | 1;
    for (let i = 0; i < d.length; i += 4) {
      // xorshift: fast deterministic per-frame noise
      s ^= s << 13;
      s ^= s >> 17;
      s ^= s << 5;
      const v = 128 + ((s & 255) - 128) * 0.9;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [frame]);

  const fadeToBlack = interpolate(t, [T.fadeOut, T.end - 0.05], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.4, 0, 0.6, 1),
  });
  const fadeIn = interpolate(t, [0, 0.6], [1, 0], clamp);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <canvas
        ref={ref}
        width={540}
        height={960}
        style={{
          width: "100%",
          height: "100%",
          mixBlendMode: "overlay",
          opacity: 0.16,
          imageRendering: "auto",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 85% 70% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 85%, rgba(0,0,0,0.85) 100%)",
        }}
      />
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: Math.max(fadeToBlack, fadeIn) }} />
    </AbsoluteFill>
  );
};
