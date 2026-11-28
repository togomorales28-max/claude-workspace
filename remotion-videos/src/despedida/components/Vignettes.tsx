import React from "react";
import { interpolate, random } from "remotion";

/**
 * Five animated "memories", each drawn in an 800x1000 frame.
 * Every one has continuous motion (steam, fire, road, fireflies, falling photos)
 * so nothing on screen is a static image.
 */
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const W = 800;
const H = 1000;

const Frame: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg
    width={W}
    height={H}
    viewBox={`0 0 ${W} ${H}`}
    style={{ display: "block" }}
  >
    {children}
  </svg>
);

/* 1 ─ Momentos compartidos: two cups by a window at golden hour. */
export const Compartidos: React.FC<{ f: number }> = ({ f }) => {
  const steam = (cx: number, cy: number, k: number) =>
    [0, 1, 2].map((i) => {
      const ph = f / 9 + i * 2 + k;
      const d = `M ${cx + (i - 1) * 14} ${cy} C ${cx + (i - 1) * 14 + Math.sin(ph) * 16} ${cy - 50}, ${cx + (i - 1) * 14 - Math.sin(ph + 1) * 18} ${cy - 100}, ${cx + (i - 1) * 14 + Math.sin(ph + 2) * 14} ${cy - 160}`;
      return (
        <path
          key={i}
          d={d}
          stroke="#fff4e0"
          strokeWidth={7}
          strokeLinecap="round"
          fill="none"
          opacity={0.22 + 0.08 * Math.sin(ph)}
          filter="url(#soft)"
        />
      );
    });
  const mug = (x: number, y: number, body: string) => (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={130} rx={95} ry={16} fill="rgba(0,0,0,0.35)" />
      <path
        d="M -70 0 L -62 120 Q -60 132 -46 132 L 46 132 Q 60 132 62 120 L 70 0 Z"
        fill={body}
      />
      <path
        d="M 66 28 Q 108 30 104 66 Q 100 98 60 96"
        stroke={body}
        strokeWidth={16}
        fill="none"
      />
      <ellipse cx={0} cy={0} rx={70} ry={14} fill="#3a2214" />
      <ellipse cx={0} cy={2} rx={62} ry={10} fill="#5b341b" />
      <path
        d="M -60 10 L -54 118"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth={8}
        strokeLinecap="round"
      />
    </g>
  );
  const glow = 0.85 + 0.15 * Math.sin(f / 20);
  return (
    <Frame>
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b1a1c" />
          <stop offset="1" stopColor="#120b0e" />
        </linearGradient>
        <linearGradient id="win" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3c2b5a" />
          <stop offset="0.55" stopColor="#e07a5f" />
          <stop offset="1" stopColor="#ffc47a" />
        </linearGradient>
        <linearGradient id="table" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6b4027" />
          <stop offset="1" stopColor="#2a160d" />
        </linearGradient>
        <linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd39a" stopOpacity={0.35} />
          <stop offset="1" stopColor="#ffd39a" stopOpacity={0} />
        </linearGradient>
        <filter id="soft">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <rect width={W} height={H} fill="url(#wall)" />
      <rect x={160} y={110} width={480} height={470} rx={8} fill="url(#win)" />
      {Array.from({ length: 14 }, (_, i) => (
        <circle
          key={i}
          cx={180 + random(`cl${i}`) * 440}
          cy={500 + random(`cy${i}`) * 70}
          r={2.5}
          fill="#fff1c4"
          opacity={0.4 + 0.6 * Math.abs(Math.sin(f / 15 + i))}
        />
      ))}
      <path
        d="M 160 545 L 220 500 L 300 530 L 380 470 L 470 520 L 560 480 L 640 520 L 640 580 L 160 580 Z"
        fill="#2b1b2e"
        opacity={0.85}
      />
      <rect x={393} y={110} width={14} height={470} fill="#1d1114" />
      <rect x={160} y={338} width={480} height={14} fill="#1d1114" />
      <rect
        x={150}
        y={100}
        width={500}
        height={490}
        rx={10}
        fill="none"
        stroke="#1d1114"
        strokeWidth={18}
      />
      <polygon
        points="160,580 640,580 760,800 40,800"
        fill="url(#shaft)"
        opacity={glow}
      />
      <rect x={0} y={700} width={W} height={300} fill="url(#table)" />
      <rect x={0} y={700} width={W} height={6} fill="#8a5a38" opacity={0.6} />
      {mug(270, 690, "#efe3cf")}
      {mug(540, 702, "#c86b4e")}
      {steam(270, 680, 0)}
      {steam(540, 692, 3)}
    </Frame>
  );
};

/* 2 ─ Risas: friends around a campfire under string lights. */
export const Risas: React.FC<{ f: number }> = ({ f }) => {
  const dip = 110 + Math.sin(f / 25) * 8;
  const bulbs = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    const x = -20 + t * 840;
    const y = 150 + 4 * dip * t * (1 - t) - t * 30;
    const on = 0.7 + 0.3 * Math.sin(f / 7 + i * 1.9);
    return { x, y, on };
  });
  const flame = (scale: number, color: string, ph: number) => {
    const s = Math.sin(f / 3 + ph);
    const s2 = Math.sin(f / 4.3 + ph * 2);
    return (
      <path
        d={`M ${-60 * scale} 0 C ${-70 * scale} ${-60 * scale}, ${(-20 + s * 10) * scale} ${-110 * scale}, ${s2 * 14 * scale} ${(-190 - s * 18) * scale} C ${(20 + s2 * 8) * scale} ${-110 * scale}, ${70 * scale} ${-60 * scale}, ${60 * scale} 0 Z`}
        fill={color}
      />
    );
  };
  const laugh = (i: number) => Math.abs(Math.sin(f / 2.6 + i * 1.4)) * 4;
  return (
    <Frame>
      <defs>
        <linearGradient id="nsky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#060a1e" />
          <stop offset="1" stopColor="#1a1630" />
        </linearGradient>
        <radialGradient id="fireGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffb25a" stopOpacity={0.75} />
          <stop offset="1" stopColor="#ff6a2a" stopOpacity={0} />
        </radialGradient>
        <filter id="bloom">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <rect width={W} height={H} fill="url(#nsky)" />
      {Array.from({ length: 40 }, (_, i) => (
        <circle
          key={i}
          cx={random(`rs${i}`) * W}
          cy={random(`rt${i}`) * 520}
          r={1.4}
          fill="#fff"
          opacity={0.3 + 0.5 * Math.abs(Math.sin(f / 11 + i))}
        />
      ))}
      <path
        d={`M -20 150 Q 400 ${150 + 2 * dip} 820 120`}
        stroke="#120d16"
        strokeWidth={3}
        fill="none"
      />
      {bulbs.map((b, i) => (
        <g key={i}>
          <circle
            cx={b.x}
            cy={b.y + 12}
            r={18}
            fill="#ffcf7a"
            opacity={0.25 * b.on}
            filter="url(#bloom)"
          />
          <circle cx={b.x} cy={b.y + 12} r={7} fill="#ffe2a6" opacity={b.on} />
        </g>
      ))}
      <rect x={0} y={760} width={W} height={240} fill="#0d0a10" />
      <ellipse
        cx={400}
        cy={800}
        rx={420 + Math.sin(f / 3) * 12}
        ry={260}
        fill="url(#fireGlow)"
      />
      {/* friends, shoulders bouncing with laughter */}
      <g fill="#0b0709">
        <g transform={`translate(150 ${790 - laugh(0)})`}>
          <circle cx={0} cy={-150} r={34} />
          <path d="M -70 0 Q -78 -90 -30 -118 L 30 -118 Q 78 -90 70 0 Z" />
        </g>
        <g transform={`translate(650 ${795 - laugh(2)})`}>
          <circle cx={0} cy={-140} r={31} />
          <path d="M -64 0 Q -72 -84 -28 -110 L 28 -110 Q 72 -84 64 0 Z" />
        </g>
      </g>
      <path
        d="M 120 650 Q 150 610 190 640"
        stroke="#ff9d4d"
        strokeWidth={3}
        fill="none"
        opacity={0.5}
      />
      <path
        d="M 612 658 Q 650 620 690 650"
        stroke="#ff9d4d"
        strokeWidth={3}
        fill="none"
        opacity={0.5}
      />
      <g transform="translate(400 860)">
        <rect
          x={-90}
          y={-14}
          width={180}
          height={26}
          rx={12}
          fill="#3a2316"
          transform="rotate(12)"
        />
        <rect
          x={-90}
          y={-14}
          width={180}
          height={26}
          rx={12}
          fill="#2e1b11"
          transform="rotate(-12)"
        />
        {flame(1, "#e8452a", 0)}
        {flame(0.75, "#ff8a2b", 1)}
        {flame(0.45, "#ffd36b", 2)}
      </g>
      {Array.from({ length: 26 }, (_, i) => {
        const life = 60;
        const t = (f + random(`sp${i}`) * life) % life;
        const x =
          400 + (random(`sx${i}`) - 0.5) * 80 + Math.sin(t / 6 + i) * 20;
        const y = 820 - t * (5 + random(`sv${i}`) * 3);
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={2.6}
            fill="#ffcf6a"
            opacity={interpolate(t, [0, 10, life], [0, 1, 0], clamp)}
          />
        );
      })}
    </Frame>
  );
};

/* 3 ─ Aventuras: driving towards the mountains at sunset (POV). */
export const Aventuras: React.FC<{ f: number }> = ({ f }) => {
  const VX = 400;
  const VY = 470;
  const dash = (k: number) => {
    const p = (((k / 7 + f * 0.022) % 1) + 1) % 1;
    const d = p * p;
    const y = VY + d * 560;
    const w = 3 + d * 26;
    const h = 6 + d * 70;
    return (
      <rect
        key={k}
        x={VX - w / 2}
        y={y}
        width={w}
        height={h}
        fill="#f6e2b5"
        opacity={Math.min(1, p * 3)}
      />
    );
  };
  const pole = (k: number, side: number) => {
    const p = (((k / 4 + f * 0.022) % 1) + 1) % 1;
    const d = p * p;
    const x = VX + side * (20 + d * 620);
    const y = VY + d * 560;
    const h = 20 + d * 380;
    return (
      <rect
        key={`${side}${k}`}
        x={x - (2 + d * 8) / 2}
        y={y - h}
        width={2 + d * 8}
        height={h}
        fill="#1a0e12"
        opacity={Math.min(1, p * 4)}
      />
    );
  };
  return (
    <Frame>
      <defs>
        <linearGradient id="asky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2a5c" />
          <stop offset="0.5" stopColor="#c8686a" />
          <stop offset="1" stopColor="#ffc27a" />
        </linearGradient>
        <radialGradient id="asun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff2cf" />
          <stop offset="0.35" stopColor="#ffd08a" stopOpacity={0.9} />
          <stop offset="1" stopColor="#ff9f6a" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={W} height={VY + 2} fill="url(#asky)" />
      <circle cx={VX} cy={VY - 40} r={170} fill="url(#asun)" />
      <path
        d={`M 0 ${VY} L 0 360 L 120 300 L 210 370 L 330 250 L 450 360 L 560 290 L 680 370 L 800 320 L 800 ${VY} Z`}
        fill="#5a3352"
        opacity={0.85}
      />
      <path
        d={`M 0 ${VY} L 0 420 L 160 380 L 280 430 L 420 395 L 520 440 L 660 400 L 800 430 L 800 ${VY} Z`}
        fill="#341d33"
      />
      <rect x={0} y={VY} width={W} height={H - VY} fill="#24151c" />
      <polygon
        points={`${VX - 8},${VY} ${VX + 8},${VY} ${VX + 520},${H} ${VX - 520},${H}`}
        fill="#3a2a30"
      />
      {Array.from({ length: 7 }, (_, k) => dash(k))}
      {Array.from({ length: 4 }, (_, k) => pole(k, 1))}
      {Array.from({ length: 4 }, (_, k) => pole(k, -1))}
      {/* dashboard + mirror: we are in the car */}
      <path
        d={`M -10 ${H} L -10 880 Q 400 820 810 880 L 810 ${H} Z`}
        fill="#0b0709"
      />
      <path
        d="M 0 884 Q 400 826 800 884"
        stroke="#ffb57a"
        strokeWidth={2}
        fill="none"
        opacity={0.35}
      />
      <rect
        x={300}
        y={-10}
        width={200}
        height={70}
        rx={18}
        fill="#0b0709"
        transform={`rotate(${Math.sin(f / 8) * 0.8} 400 30)`}
      />
      <rect
        x={318}
        y={6}
        width={164}
        height={40}
        rx={10}
        fill="#b8696a"
        opacity={0.6}
      />
    </Frame>
  );
};

/* 4 ─ Conversaciones: a bench under a street lamp, talking for hours. */
export const Conversaciones: React.FC<{ f: number }> = ({ f }) => {
  const turn = Math.floor(f / 22) % 2; // who is talking
  const typing = (cx: number, cy: number, active: boolean, key: string) => (
    <g
      key={key}
      opacity={active ? 1 : 0.35}
      transform={`translate(${cx} ${cy}) scale(${active ? 1 : 0.92})`}
    >
      <rect x={-78} y={-40} width={156} height={80} rx={34} fill="#f6ecd8" />
      <path
        d={
          key === "l"
            ? "M -30 38 L -46 70 L -6 40 Z"
            : "M 30 38 L 46 70 L 6 40 Z"
        }
        fill="#f6ecd8"
      />
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          cx={-32 + i * 32}
          cy={0}
          r={9}
          fill="#6b4a3a"
          opacity={
            active ? 0.35 + 0.65 * Math.max(0, Math.sin(f / 3 - i)) : 0.4
          }
        />
      ))}
    </g>
  );
  return (
    <Frame>
      <defs>
        <linearGradient id="csky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070b22" />
          <stop offset="1" stopColor="#1d2347" />
        </linearGradient>
        <radialGradient id="cone" cx="0.5" cy="0" r="1">
          <stop offset="0" stopColor="#ffd796" stopOpacity={0.55} />
          <stop offset="1" stopColor="#ffd796" stopOpacity={0} />
        </radialGradient>
        <filter id="cblur">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      <rect width={W} height={H} fill="url(#csky)" />
      <circle cx={620} cy={170} r={56} fill="#f4ecd4" />
      <circle cx={645} cy={155} r={52} fill="#0c1230" />
      <path
        d="M 0 700 L 0 600 L 60 600 L 60 560 L 120 560 L 120 620 L 200 620 L 200 540 L 260 540 L 260 640 L 340 640 L 340 590 L 420 590 L 420 650 L 520 650 L 520 570 L 600 570 L 600 630 L 700 630 L 700 590 L 800 590 L 800 700 Z"
        fill="#141838"
      />
      {Array.from({ length: 18 }, (_, i) => (
        <rect
          key={i}
          x={10 + random(`wx${i}`) * 770}
          y={580 + random(`wy${i}`) * 100}
          width={6}
          height={8}
          fill="#ffd98a"
          opacity={0.3 + 0.5 * Math.abs(Math.sin(f / 25 + i))}
        />
      ))}
      <rect x={0} y={760} width={W} height={240} fill="#0d0f20" />
      <polygon points="560,250 420,860 760,860 640,250" fill="url(#cone)" />
      <rect x={592} y={250} width={12} height={620} fill="#0a0a14" />
      <path d="M 560 250 L 640 250 L 620 222 L 580 222 Z" fill="#0a0a14" />
      <circle cx={600} cy={258} r={16} fill="#fff1c6" />
      <circle
        cx={600}
        cy={258}
        r={44}
        fill="#ffd796"
        opacity={0.35}
        filter="url(#cblur)"
      />
      {/* bench */}
      <g fill="#0a0a14">
        <rect x={180} y={760} width={360} height={14} rx={4} />
        <rect x={180} y={712} width={360} height={12} rx={4} />
        <rect x={200} y={774} width={12} height={60} />
        <rect x={508} y={774} width={12} height={60} />
      </g>
      <g fill="#0a0a14">
        <circle cx={290} cy={636} r={30} />
        <path d="M 240 760 Q 236 690 262 668 L 318 668 Q 344 690 340 760 Z" />
        <circle cx={432} cy={642} r={28} />
        <path d="M 384 760 Q 382 696 406 676 L 458 676 Q 482 696 478 760 Z" />
      </g>
      <path
        d="M 330 690 Q 380 700 404 704"
        stroke="#0a0a14"
        strokeWidth={14}
        strokeLinecap="round"
        fill="none"
      />
      {typing(250, 520, turn === 0, "l")}
      {typing(470, 500, turn === 1, "r")}
      {Array.from({ length: 12 }, (_, i) => {
        const x = 100 + random(`ff${i}`) * 600 + Math.sin(f / 17 + i) * 30;
        const y = 700 + random(`fg${i}`) * 220 + Math.cos(f / 13 + i) * 20;
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={3}
            fill="#e8ff9a"
            opacity={0.3 + 0.7 * Math.abs(Math.sin(f / 9 + i * 2))}
          />
        );
      })}
    </Frame>
  );
};

/* 5 ─ Recuerdos inolvidables: polaroids falling and developing on a table. */
const Photo: React.FC<{ kind: number; dev: number }> = ({ kind, dev }) => {
  const scenes = [
    // sunset sea
    <g key="a">
      <rect width={200} height={200} fill="#e58a62" />
      <rect width={200} height={110} fill="#5a3a6a" />
      <circle cx={100} cy={118} r={28} fill="#ffe0a0" />
      <rect y={128} width={200} height={72} fill="#3a2a4a" />
    </g>,
    // campfire night
    <g key="b">
      <rect width={200} height={200} fill="#0e1028" />
      <ellipse cx={100} cy={150} rx={70} ry={30} fill="#ff8a3a" opacity={0.6} />
      <path d="M 85 160 Q 100 100 115 160 Z" fill="#ffd36b" />
    </g>,
    // mountains road
    <g key="c">
      <rect width={200} height={200} fill="#ffb27a" />
      <path
        d="M 0 120 L 60 60 L 110 110 L 160 50 L 200 100 L 200 200 L 0 200 Z"
        fill="#5a3352"
      />
      <polygon points="96,120 104,120 160,200 40,200" fill="#2a1a24" />
    </g>,
    // two figures under the moon
    <g key="d">
      <rect width={200} height={200} fill="#18204a" />
      <circle cx={150} cy={50} r={18} fill="#f4ecd4" />
      <circle cx={80} cy={120} r={10} fill="#05060f" />
      <circle cx={110} cy={124} r={9} fill="#05060f" />
      <rect x={68} y={132} width={24} height={60} rx={8} fill="#05060f" />
      <rect x={99} y={134} width={22} height={58} rx={8} fill="#05060f" />
    </g>,
  ];
  return (
    <g>
      {scenes[kind]}
      {/* developing: starts milky and fades into colour */}
      <rect width={200} height={200} fill="#e9e2d0" opacity={1 - dev} />
    </g>
  );
};

export const Recuerdos: React.FC<{ f: number }> = ({ f }) => {
  const photos = [
    { at: 0, x: 250, y: 330, rot: -9, kind: 0 },
    { at: 12, x: 520, y: 380, rot: 7, kind: 1 },
    { at: 24, x: 300, y: 640, rot: 5, kind: 2 },
    { at: 36, x: 540, y: 690, rot: -6, kind: 3 },
  ];
  return (
    <div
      style={{
        width: W,
        height: H,
        position: "relative",
        overflow: "hidden",
        perspective: 900,
      }}
    >
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="lamp" cx="0.5" cy="0.45" r="0.7">
            <stop offset="0" stopColor="#7a4a2c" />
            <stop offset="1" stopColor="#1a0e09" />
          </radialGradient>
        </defs>
        <rect width={W} height={H} fill="url(#lamp)" />
        {Array.from({ length: 9 }, (_, i) => (
          <path
            key={i}
            d={`M 0 ${80 + i * 110} Q 400 ${60 + i * 110 + Math.sin(i) * 20} 800 ${90 + i * 110}`}
            stroke="#000"
            strokeWidth={2}
            opacity={0.18}
            fill="none"
          />
        ))}
      </svg>
      {photos.map((p, i) => {
        const t = interpolate(f, [p.at, p.at + 18], [0, 1], {
          ...clamp,
          easing: (x) => 1 - Math.pow(1 - x, 3),
        });
        if (f < p.at) return null;
        const dev = interpolate(f, [p.at + 14, p.at + 50], [0, 1], clamp);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: p.x - 130,
              top: p.y - 150,
              width: 260,
              height: 300,
              transformStyle: "preserve-3d",
              transform: `translateZ(${(1 - t) * 520}px) rotateX(${(1 - t) * 50}deg) rotateZ(${p.rot + (1 - t) * 30}deg)`,
              opacity: Math.min(1, t * 3),
              boxShadow: `0 ${8 + (1 - t) * 40}px ${20 + (1 - t) * 50}px rgba(0,0,0,${0.55 - 0.3 * (1 - t)})`,
              background: "#f4efe3",
              borderRadius: 4,
            }}
          >
            <svg width={260} height={300} viewBox="0 0 260 300">
              <g transform="translate(30 26)">
                <Photo kind={p.kind} dev={dev} />
              </g>
            </svg>
          </div>
        );
      })}
    </div>
  );
};

export const VIGNETTE_COMPONENTS = {
  compartidos: Compartidos,
  risas: Risas,
  aventuras: Aventuras,
  conversaciones: Conversaciones,
  recuerdos: Recuerdos,
} as const;
