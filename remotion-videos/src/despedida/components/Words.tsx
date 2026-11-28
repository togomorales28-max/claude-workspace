import React from "react";
import { Easing, interpolate } from "remotion";
import { lineById, timeLine } from "../narration";
import { C, SERIF } from "../theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.22, 1, 0.36, 1);

/** One word that surfaces from blur exactly when it is spoken. */
const RevealWord: React.FC<{
  text: string;
  em: boolean;
  at: number;
  frame: number;
}> = ({ text, em, at, frame }) => {
  const t = interpolate(frame, [at - 3, at + 16], [0, 1], {
    ...clamp,
    easing: ease,
  });
  return (
    <span
      style={{
        display: "inline-block",
        opacity: t,
        filter: `blur(${(1 - t) * 10}px)`,
        transform: `translateY(${(1 - t) * 14}px)`,
        ...(em
          ? {
              color: C.goldLight,
              textShadow: `0 0 ${24 * t}px rgba(227,182,100,0.65), 0 2px 10px rgba(0,0,0,0.6)`,
            }
          : {}),
      }}
    >
      {text}
    </span>
  );
};

/**
 * Large centred text (scene 1 and the final lines). The whole layout is set
 * from the start so nothing reflows; each word appears as it is spoken.
 * Uses the absolute frame (pass `globalFrame`).
 */
export const CenterLine: React.FC<{
  id: string;
  globalFrame: number;
  size?: number;
  top: number;
  fadeOutAt?: number;
  width?: number;
}> = ({ id, globalFrame, size = 70, top, fadeOutAt, width = 860 }) => {
  const line = lineById(id);
  const { phrases } = timeLine(line);
  const out = fadeOutAt
    ? interpolate(globalFrame, [fadeOutAt - 18, fadeOutAt], [1, 0], clamp)
    : 1;
  return (
    <div
      style={{
        position: "absolute",
        left: 540 - width / 2,
        width,
        top,
        textAlign: "center",
        fontFamily: SERIF,
        fontStyle: "italic",
        fontWeight: 500,
        fontSize: size,
        lineHeight: 1.22,
        color: C.cream,
        textShadow: "0 2px 18px rgba(0,0,0,0.75)",
        opacity: out,
        filter: out < 1 ? `blur(${(1 - out) * 6}px)` : undefined,
      }}
    >
      {phrases.map((p, k) => (
        <div key={k}>
          {p.words.map((w, i) => (
            <React.Fragment key={i}>
              <RevealWord
                text={w.text}
                em={w.em}
                at={w.start}
                frame={globalFrame}
              />
              {i < p.words.length - 1 ? " " : null}
            </React.Fragment>
          ))}
        </div>
      ))}
    </div>
  );
};

/**
 * Elegant subtitles under the image: one phrase at a time, words revealed
 * as spoken, phrase dissolves when the next begins. Kept clear of TikTok's
 * bottom description area and right-hand buttons.
 */
export const LowerSubtitles: React.FC<{
  ids: string[];
  globalFrame: number;
  top?: number;
}> = ({ ids, globalFrame, top = 1350 }) => {
  const phrases = ids.flatMap((id) => timeLine(lineById(id)).phrases);
  const current = phrases.find(
    (p) => globalFrame >= p.start - 3 && globalFrame < p.end + 8,
  );
  if (!current) return null;
  const out = interpolate(
    globalFrame,
    [current.end - 2, current.end + 8],
    [1, 0],
    clamp,
  );
  return (
    <div
      style={{
        position: "absolute",
        left: 90,
        width: 840,
        top,
        height: 190,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        fontFamily: SERIF,
        fontStyle: "italic",
        fontWeight: 600,
        fontSize: 66,
        lineHeight: 1.15,
        color: C.cream,
        textShadow: "0 2px 12px rgba(0,0,0,0.85), 0 0 30px rgba(0,0,0,0.5)",
        opacity: out,
      }}
    >
      <div>
        {current.words.map((w, i) => (
          <React.Fragment key={i}>
            <RevealWord
              text={w.text}
              em={w.em}
              at={w.start}
              frame={globalFrame}
            />
            {i < current.words.length - 1 ? " " : null}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
