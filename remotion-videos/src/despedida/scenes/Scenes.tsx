import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  random,
  useCurrentFrame,
} from "remotion";
import {
  AnamorphicFlare,
  LightLeak,
  Particles3D,
} from "../components/Cinematic";
import { GoldName, Label } from "../components/GoldName";
import { Lanterns } from "../components/Landscape";
import { VIGNETTE_COMPONENTS } from "../components/Vignettes";
import { CenterLine, LowerSubtitles } from "../components/Words";
import { FINAL, NOMBRES, SCENES, VIGNETTE_DUR, VIGNETTES } from "../timeline";
import { C } from "../theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ───────────── Scene 1 · Introducción (0–8 s) ───────────── */
export const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const g = SCENES.intro.from + f;
  const light = interpolate(f, [0, 60], [0, 1], clamp);
  const push = interpolate(f, [0, 260], [1, 1.05]);
  return (
    <AbsoluteFill style={{ background: C.black }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 70% 45% at 50% 52%, rgba(28,40,84,${0.9 * light}) 0%, rgba(6,10,26,${light}) 55%, ${C.black} 100%)`,
        }}
      />
      <Particles3D
        count={130}
        seed="intro"
        dolly={0.9}
        rise={0.25}
        opacity={light}
        globalFrame={g}
      />
      <AnamorphicFlare
        y={960}
        intensity={interpolate(f, [10, 40, 110], [0, 0.8, 0], clamp)}
        width={interpolate(f, [10, 70], [200, 1500], clamp)}
      />
      <AbsoluteFill style={{ transform: `scale(${push})` }}>
        <CenterLine
          id="01_huella"
          globalFrame={g}
          top={700}
          size={84}
          fadeOutAt={SCENES.recuerdos.from + 20}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ───────────── Scene 2 · Los recuerdos (8–20 s) ───────────── */
const FRAME_W = 800;
const FRAME_H = 1000;
const SWAP = 10; // film advance between memories

export const Recuerdos: React.FC = () => {
  const f = useCurrentFrame();
  const g = SCENES.recuerdos.from + f;
  const idx = Math.min(VIGNETTES.length - 1, Math.floor(f / VIGNETTE_DUR));
  const local = f - VIGNETTES[idx].from;
  // film advance: during the last SWAP frames the strip pulls the next frame in
  const advancing = idx < VIGNETTES.length - 1 && local > VIGNETTE_DUR - SWAP;
  const adv = advancing
    ? interpolate(local, [VIGNETTE_DUR - SWAP, VIGNETTE_DUR], [0, 1], {
        ...clamp,
        easing: Easing.inOut(Easing.cubic),
      })
    : 0;
  const leak = VIGNETTES.slice(1).reduce(
    (m, v) =>
      Math.max(
        m,
        interpolate(f, [v.from - 12, v.from, v.from + 14], [0, 0.55, 0], clamp),
      ),
    0,
  );
  const weaveX = (random(`wx${f}`) - 0.5) * 2.2;
  const weaveY = (random(`wy${f}`) - 0.5) * 2.2;
  const flicker = 0.94 + random(`fl${f}`) * 0.08;
  const tiltY = interpolate(f, [0, 384], [-8, 6]);
  const zoom = interpolate(f, [0, 384], [0.97, 1.05]);
  const sprocket = (f * 3) % 72;

  const current = VIGNETTES[idx];
  const next = VIGNETTES[Math.min(idx + 1, VIGNETTES.length - 1)];
  const Cur = VIGNETTE_COMPONENTS[current.key];
  const Nxt = VIGNETTE_COMPONENTS[next.key];
  const labelOpacity = (v: (typeof VIGNETTES)[number]) =>
    interpolate(
      f,
      [
        v.from + 4,
        v.from + 16,
        v.from + VIGNETTE_DUR - 8,
        v.from + VIGNETTE_DUR,
      ],
      [0, 1, 1, 0],
      clamp,
    );

  return (
    <AbsoluteFill style={{ background: "#07050a" }}>
      {/* projector beam + dust */}
      <div
        style={{
          position: "absolute",
          left: 540 - 700,
          top: -300,
          width: 1400,
          height: 1700,
          background:
            "radial-gradient(ellipse 50% 60% at 50% 0%, rgba(255,214,160,0.16), rgba(255,214,160,0) 70%)",
        }}
      />
      <Particles3D
        count={60}
        seed="dust"
        dolly={0.2}
        rise={0.15}
        opacity={0.6}
        color="#ffe2b8"
        globalFrame={g}
      />

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 290,
          height: FRAME_H,
          perspective: 1800,
        }}
      >
        <div
          style={{
            position: "relative",
            margin: "0 auto",
            width: FRAME_W + 120,
            height: FRAME_H,
            transform: `rotateY(${tiltY}deg) rotateX(3deg) scale(${zoom}) translate(${weaveX}px, ${weaveY}px)`,
            filter: `brightness(${flicker}) sepia(0.12) saturate(1.05)`,
          }}
        >
          {/* film base with moving sprocket holes */}
          <div
            style={{
              position: "absolute",
              inset: "-40px 0",
              background: "#120d0b",
              borderRadius: 6,
              boxShadow:
                "0 30px 90px rgba(0,0,0,0.8), 0 0 60px rgba(255,190,120,0.12)",
              backgroundImage: `repeating-linear-gradient(180deg, transparent 0 ${18}px, #2b221d ${18}px ${54}px, transparent ${54}px 72px)`,
              backgroundSize: "26px 72px",
              backgroundRepeat: "repeat-y",
              backgroundPosition: `16px ${-sprocket}px, ${FRAME_W + 78}px ${-sprocket}px`,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 16,
              top: -40,
              bottom: -40,
              width: 26,
              backgroundImage:
                "repeating-linear-gradient(180deg, transparent 0 20px, #d9cbb8 20px 52px, transparent 52px 72px)",
              backgroundPosition: `0 ${-sprocket}px`,
              opacity: 0.55,
              borderRadius: 3,
            }}
          />
          <div
            style={{
              position: "absolute",
              right: 16,
              top: -40,
              bottom: -40,
              width: 26,
              backgroundImage:
                "repeating-linear-gradient(180deg, transparent 0 20px, #d9cbb8 20px 52px, transparent 52px 72px)",
              backgroundPosition: `0 ${-sprocket}px`,
              opacity: 0.55,
              borderRadius: 3,
            }}
          />

          {/* picture gate */}
          <div
            style={{
              position: "absolute",
              left: 60,
              top: 0,
              width: FRAME_W,
              height: FRAME_H,
              overflow: "hidden",
              borderRadius: 4,
              background: "#000",
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 0,
                top: -adv * FRAME_H,
                width: FRAME_W,
                height: FRAME_H,
                filter: adv
                  ? `blur(${Math.sin(adv * Math.PI) * 6}px)`
                  : undefined,
              }}
            >
              <div
                style={{
                  transform: `scale(${1 + local / 900})`,
                  transformOrigin: "50% 60%",
                }}
              >
                <Cur f={local} />
              </div>
            </div>
            {advancing && (
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: (1 - adv) * FRAME_H,
                  width: FRAME_W,
                  height: FRAME_H,
                  filter: `blur(${Math.sin(adv * Math.PI) * 6}px)`,
                }}
              >
                <Nxt f={0} />
              </div>
            )}
            {/* warm grade, gate vignette, scratches */}
            <AbsoluteFill
              style={{
                background: "rgba(255,200,140,0.1)",
                mixBlendMode: "soft-light",
              }}
            />
            <AbsoluteFill
              style={{
                background:
                  "radial-gradient(ellipse 75% 70% at 50% 50%, transparent 55%, rgba(0,0,0,0.6) 100%)",
              }}
            />
            {random(`sc${Math.floor(f / 3)}`) > 0.6 && (
              <div
                style={{
                  position: "absolute",
                  left: random(`sx${Math.floor(f / 3)}`) * FRAME_W,
                  top: 0,
                  width: 1.5,
                  height: FRAME_H,
                  background: "rgba(255,240,220,0.25)",
                }}
              />
            )}
          </div>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 222,
          display: "flex",
          justifyContent: "center",
        }}
      >
        {VIGNETTES.map((v) => (
          <div key={v.key} style={{ position: "absolute" }}>
            <Label text={v.label} opacity={labelOpacity(v)} />
          </div>
        ))}
      </div>
      <LightLeak intensity={leak} />
      <LowerSubtitles ids={["02_recuerdos"]} globalFrame={g} top={1345} />
    </AbsoluteFill>
  );
};

/* ───────────── Scene 3 · Los protagonistas (20–32 s) ───────────── */
export const Nombres: React.FC = () => {
  const f = useCurrentFrame();
  const g = SCENES.nombres.from + f;
  const T = NOMBRES;
  const together = interpolate(f, [T.together, T.together + 40], [0, 1], clamp);
  const rays = 0.25 + 0.75 * together;
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 65% 40% at 50% 46%, rgba(227,182,100,${0.1 + 0.22 * together}) 0%, rgba(20,26,60,0.9) 50%, ${C.black} 100%)`,
        }}
      />
      {/* golden god rays */}
      <AbsoluteFill
        style={{
          opacity: rays * 0.55,
          background: `repeating-conic-gradient(from ${f * 0.12}deg at 50% 46%, rgba(255,214,150,0.22) 0deg 4deg, rgba(255,214,150,0) 4deg 15deg)`,
          WebkitMaskImage:
            "radial-gradient(circle at 50% 46%, #000 0%, transparent 62%)",
          maskImage:
            "radial-gradient(circle at 50% 46%, #000 0%, transparent 62%)",
        }}
      />
      <Particles3D
        count={110}
        seed="names"
        dolly={0.5}
        rise={0.4}
        globalFrame={g}
      />
      <AnamorphicFlare
        y={880}
        intensity={interpolate(
          f,
          [T.together + 6, T.together + 26, T.together + 90],
          [0, 0.9, 0.25],
          clamp,
        )}
      />

      {/* solo names */}
      <Centered top={800}>
        <GoldName
          text="RUBÉN"
          frame={f}
          start={T.ruben}
          size={190}
          exitAt={T.katy - 14}
        />
      </Centered>
      <Centered top={800}>
        <GoldName
          text="KATY"
          frame={f}
          start={T.katy}
          size={190}
          exitAt={T.together - 12}
        />
      </Centered>

      {/* together */}
      <Centered top={590}>
        <GoldName
          text="RUBÉN"
          frame={f}
          start={T.together}
          size={150}
          stagger={3}
        />
      </Centered>
      <Centered top={790}>
        <GoldName
          text="&"
          frame={f}
          start={T.together + 14}
          size={170}
          italic
          tracking={0}
        />
      </Centered>
      <Centered top={990}>
        <GoldName
          text="KATY"
          frame={f}
          start={T.together + 18}
          size={150}
          stagger={3}
        />
      </Centered>
      <LowerSubtitles ids={["05_para_ustedes"]} globalFrame={g} top={1345} />
    </AbsoluteFill>
  );
};

const Centered: React.FC<{ top: number; children: React.ReactNode }> = ({
  top,
  children,
}) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      right: 0,
      top,
      display: "flex",
      justifyContent: "center",
    }}
  >
    {children}
  </div>
);

/* ───────────── Scene 4 · El mensaje (32–48 s) ─────────────
 * The sunset itself is the persistent <Landscape/> layer (see Despedida.tsx). */
export const Mensaje: React.FC = () => {
  const f = useCurrentFrame();
  const g = SCENES.mensaje.from + f;
  return (
    <AbsoluteFill>
      <Particles3D
        count={70}
        seed="sunset"
        dolly={-0.4}
        rise={0.2}
        color="#ffd6a0"
        opacity={0.8}
        globalFrame={g}
      />
      <LightLeak intensity={0.18 + 0.08 * Math.sin(f / 40)} hue="gold" />
      <SubtitleShade />
      <LowerSubtitles
        ids={["06_caminos", "07_deseamos", "08_aprecian"]}
        globalFrame={g}
        top={1345}
      />
    </AbsoluteFill>
  );
};

const SubtitleShade = () => (
  <div
    style={{
      position: "absolute",
      left: 0,
      right: 0,
      top: 1260,
      height: 400,
      background:
        "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(2,3,10,0.5) 45%, rgba(0,0,0,0) 100%)",
    }}
  />
);

/* ───────────── Scene 5 · Despedida final (48–60 s) ───────────── */
export const Final: React.FC = () => {
  const f = useCurrentFrame();
  const g = SCENES.final.from + f;
  const burst = interpolate(f, [0, 8, 50], [0, 0.75, 0], clamp);
  const toBlack = interpolate(f, [FINAL.fadeToBlack, 358], [0, 1], {
    ...clamp,
    easing: Easing.in(Easing.quad),
  });
  return (
    <AbsoluteFill>
      <Lanterns frame={f} />
      <Particles3D
        count={90}
        seed="final"
        dolly={0.35}
        rise={0.5}
        globalFrame={g}
      />
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 80% 30% at 50% 26%, rgba(2,4,16,0.55), rgba(0,0,0,0) 70%)",
        }}
      />
      <AnamorphicFlare
        y={400}
        intensity={interpolate(
          f,
          [FINAL.names + 4, FINAL.names + 30, FINAL.names + 140],
          [0, 1, 0.3],
          clamp,
        )}
      />
      <Centered top={330}>
        <GoldName
          text="RUBÉN & KATY"
          frame={f}
          start={FINAL.names}
          size={104}
          stagger={3}
          tracking={0.1}
        />
      </Centered>
      <CenterLine
        id="09_hasta_pronto"
        globalFrame={g}
        top={740}
        size={78}
        fadeOutAt={1646}
      />
      <CenterLine id="10_gracias" globalFrame={g} top={780} size={86} />
      <LightLeak intensity={burst} hue="gold" />
      <AbsoluteFill style={{ background: "#000", opacity: toBlack }} />
    </AbsoluteFill>
  );
};
