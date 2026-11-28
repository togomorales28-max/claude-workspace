import React from "react";
import { Easing, interpolate } from "remotion";
import { C, GOLD_GRADIENT, SERIF } from "../theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * A name whose letters rise out of depth (3D rotate + blur) and settle in gold,
 * with a specular shine sweeping across once they land.
 */
export const GoldName: React.FC<{
  text: string;
  frame: number;
  start: number;
  size: number;
  stagger?: number;
  exitAt?: number;
  italic?: boolean;
  tracking?: number;
}> = ({
  text,
  frame,
  start,
  size,
  stagger = 4,
  exitAt,
  italic = false,
  tracking = 0.14,
}) => {
  const letters = Array.from(text);
  const exit =
    exitAt !== undefined
      ? interpolate(frame, [exitAt, exitAt + 14], [0, 1], {
          ...clamp,
          easing: Easing.in(Easing.cubic),
        })
      : 0;
  const shineStart = start + letters.length * stagger + 14;
  const shine = interpolate(
    frame,
    [shineStart, shineStart + 34],
    [-40, 140],
    clamp,
  );
  const settle = interpolate(
    frame,
    [start, start + letters.length * stagger + 30],
    [0, 1],
    clamp,
  );

  const renderLetters = (layer: "gold" | "shine") =>
    letters.map((ch, i) => {
      const t = interpolate(
        frame,
        [start + i * stagger, start + i * stagger + 26],
        [0, 1],
        { ...clamp, easing: ease },
      );
      return (
        <span
          key={i}
          style={{
            display: "inline-block",
            whiteSpace: "pre",
            opacity: t,
            transform: `translateY(${(1 - t) * 60}px) translateZ(${(1 - t) * -400}px) rotateX(${(1 - t) * 75}deg)`,
            filter: layer === "gold" ? `blur(${(1 - t) * 14}px)` : undefined,
            ...(layer === "gold"
              ? {
                  background: GOLD_GRADIENT,
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }
              : { color: "#fffaf0" }),
          }}
        >
          {ch}
        </span>
      );
    });

  const common: React.CSSProperties = {
    fontFamily: SERIF,
    fontWeight: 600,
    fontStyle: italic ? "italic" : "normal",
    fontSize: size,
    letterSpacing: `${tracking}em`,
    paddingLeft: `${tracking}em`,
    lineHeight: 1,
    whiteSpace: "nowrap",
    transformStyle: "preserve-3d",
  };

  return (
    <div
      style={{
        position: "relative",
        perspective: 900,
        opacity: 1 - exit,
        transform: `translateY(${-exit * 60}px) scale(${1 + exit * 0.06})`,
        filter: `blur(${exit * 10}px) drop-shadow(0 0 ${18 + 22 * settle}px rgba(227,182,100,${0.25 + 0.3 * settle}))`,
      }}
    >
      <div style={common}>{renderLetters("gold")}</div>
      {/* shine pass: same letters, masked by a moving highlight */}
      <div
        style={{
          ...common,
          position: "absolute",
          inset: 0,
          mixBlendMode: "screen",
          WebkitMaskImage: `linear-gradient(105deg, transparent ${shine - 18}%, #000 ${shine}%, transparent ${shine + 18}%)`,
          maskImage: `linear-gradient(105deg, transparent ${shine - 18}%, #000 ${shine}%, transparent ${shine + 18}%)`,
          opacity: 0.85,
        }}
      >
        {renderLetters("shine")}
      </div>
    </div>
  );
};

/** Small spaced caps label (e.g. the memory titles). */
export const Label: React.FC<{ text: string; opacity: number }> = ({
  text,
  opacity,
}) => (
  <div
    style={{
      fontFamily: "Montserrat",
      fontWeight: 600,
      fontSize: 26,
      letterSpacing: "0.42em",
      paddingLeft: "0.42em",
      textTransform: "uppercase",
      color: C.gold,
      opacity,
      textShadow: "0 2px 10px rgba(0,0,0,0.7)",
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);
