import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { display } from "../fonts";
import { PALETTE } from "../timeline";

const expoOut = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.6, 0, 0.4, 1);
const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type WordProps = {
  text: string;
  delay: number; // s, local to the headline
  exitDelay: number; // s
  weight: number;
  accent?: boolean;
};

const Word: React.FC<WordProps> = ({ text, delay, exitDelay, weight, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const inP = interpolate(t, [delay, delay + 1.1], [0, 1], { ...c, easing: expoOut });
  const outP = interpolate(t, [exitDelay, exitDelay + 0.7], [0, 1], { ...c, easing: inOut });

  return (
    <span
      style={{
        display: "inline-block",
        overflow: "hidden",
        padding: "0.04em 0.08em 0.16em 0",
        marginBottom: "-0.12em",
        verticalAlign: "top",
      }}
    >
      <span
        style={{
          display: "inline-block",
          fontWeight: weight,
          translate: `0px ${(1 - inP) * 105 - outP * 38}%`,
          rotate: `${(1 - inP) * 4}deg`,
          opacity: interpolate(inP, [0, 0.35], [0, 1], c) * (1 - outP),
          filter: `blur(${(1 - inP) * 10 + outP * 14}px)`,
          letterSpacing: `${interpolate(inP, [0, 1], [0.06, -0.025])}em`,
          ...(accent
            ? {
                backgroundImage: `linear-gradient(100deg, ${PALETTE.ice} 0%, ${PALETTE.ice} 38%, #ffffff 46%, ${PALETTE.cyan} 52%, ${PALETTE.ice} 62%, ${PALETTE.ice} 100%)`,
                backgroundSize: "300% 100%",
                backgroundPosition: `${interpolate(t, [delay + 0.6, delay + 2.4], [100, 0], { ...c, easing: inOut })}% 0%`,
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
              }
            : { color: PALETTE.ice }),
        }}
      >
        {text}
      </span>
    </span>
  );
};

/** «El futuro comienza hoy» — local time 0 = 10 s in the master timeline. */
export const Headline: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const exit = 4.35;

  return (
    <AbsoluteFill
      style={{
        fontFamily: display,
        justifyContent: "center",
        padding: "0 96px",
        scale: interpolate(t, [0, 5], [1, 1.045], c),
      }}
    >
      <div style={{ marginTop: -40 }}>
        {/* hairline that "writes" the beat before the words land */}
        <div
          style={{
            height: 2,
            width: 168,
            marginBottom: 54,
            background: `linear-gradient(90deg, ${PALETTE.cyan}, rgba(86,214,255,0))`,
            boxShadow: `0 0 18px ${PALETTE.cyan}`,
            transformOrigin: "left center",
            scale: `${interpolate(t, [0.05, 0.9], [0, 1], { ...c, easing: expoOut })} 1`,
            opacity: interpolate(t, [exit - 0.2, exit + 0.4], [1, 0], c),
          }}
        />
        <div style={{ fontSize: 156, lineHeight: 1.02, color: PALETTE.ice }}>
          <div>
            <Word text="El" delay={0.18} exitDelay={exit} weight={200} />{" "}
            <Word text="futuro" delay={0.3} exitDelay={exit + 0.05} weight={200} />
          </div>
          <div>
            <Word text="comienza" delay={0.52} exitDelay={exit + 0.1} weight={200} />
          </div>
          <div>
            <Word text="hoy." delay={0.86} exitDelay={exit + 0.16} weight={600} accent />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
