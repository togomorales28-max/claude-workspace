import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Cam, Env, Fog, LightBeam } from "../three/common";
import { Bear } from "../three/Animals";
import { Field, Particles } from "../three/World";
import { textTexture } from "../three/textures";
import { cue } from "../lib/cues";
import { C, FONT_COND, FONT_DISPLAY } from "../lib/theme";
import { easeInOutCubic, easeOutBack, lerp, prog, shake, useTime } from "../lib/time";
import { Kicker, Reveal } from "../overlays/Text";

/** Momento (s) en que cae cada ficha: sincronizado con "ocho victorias consecutivas". */
export const CHIP_TIMES = [...Array(8)].map((_, i) => cue("s3", "lleva") + i * 0.3);
const CHIP_X0 = -11.5, GAP = 3.3;
export const chipX = (i: number) => CHIP_X0 + i * GAP;

const Chip: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const tex = textTexture("chip" + i, 512, 512, (g) => {
    g.fillStyle = C.chiNavy; g.beginPath(); g.arc(256, 256, 256, 0, 7); g.fill();
    g.strokeStyle = C.chiOrange; g.lineWidth = 34; g.beginPath(); g.arc(256, 256, 220, 0, 7); g.stroke();
    g.save(); g.translate(256, 256); g.rotate(-Math.PI / 2); g.translate(-256, -256);
    g.fillStyle = "#fff"; g.font = "120px Bebas"; g.textAlign = "center"; g.fillText("VICTORIA", 256, 190);
    g.fillStyle = C.yellow; g.font = "260px Bebas"; g.fillText(String(i + 1), 256, 400); g.restore();
  });
  // caída en cascada: cada ficha se vuelca hacia atrás sobre su canto (aceleración de gravedad + rebote)
  const k = prog(t, CHIP_TIMES[i], CHIP_TIMES[i] + 0.4);
  const bounce = k >= 1 ? Math.abs(Math.sin(prog(t, CHIP_TIMES[i] + 0.4, CHIP_TIMES[i] + 0.7) * Math.PI)) * 0.08 * (1 - prog(t, CHIP_TIMES[i] + 0.4, CHIP_TIMES[i] + 0.7)) : 0;
  const ang = -(Math.PI / 2) * k * k + bounce;
  return (
    <group position={[chipX(i), 0, 2.5]} rotation={[ang, 0, 0]}>
      <mesh position={[0, 1.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.5, 1.5, 0.32, 64]} />
        <meshPhysicalMaterial attach="material-0" color={C.chiOrange} metalness={0.7} roughness={0.25} clearcoat={1} />
        <meshPhysicalMaterial attach="material-1" map={tex} metalness={0.3} roughness={0.3} clearcoat={1} />
        <meshPhysicalMaterial attach="material-2" map={tex} metalness={0.3} roughness={0.3} clearcoat={1} />
      </mesh>
    </group>
  );
};

export const S3Bear: React.FC = () => {
  const t = useTime();
  const L = t - 10;
  const shot = L < 2 ? 0 : L < 4 ? 1 : L < 6 ? 2 : 3;
  const bearX = lerp(-20, 14, L / 8);
  const phase = L * 0.9;
  // planos cada 2 s
  const cams: { pos: [number, number, number]; look: [number, number, number]; fov: number }[] = [
    { pos: [lerp(chipX(0), chipX(7), easeInOutCubic(prog(t, 10.2, 12.9))), 4.2, 17], look: [lerp(chipX(0), chipX(7), easeInOutCubic(prog(t, 10.2, 12.9))), 3.2, 0], fov: 46 },
    { pos: [bearX + 17, 1.4, 9], look: [bearX + 1, 5.2, -5], fov: 46 },
    { pos: [lerp(-4, 4, (L - 4) / 2), 34, 9], look: [0, 0, 1], fov: 46 },
    { pos: [bearX + 17, 5, 8], look: [bearX + 3, 5, -5], fov: 36 },
  ];
  const c = cams[shot];
  const stomp = Math.max(0, Math.sin(phase * Math.PI * 2)) ** 8;
  const sh = shake(t, 0.05 * stomp * (shot === 1 ? 2 : 1));
  return (
    <AbsoluteFill>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 44, position: [0, 3, 15] }}>
        <color attach="background" args={["#05070c"]} />
        <Fog color="#06080e" near={25} far={120} />
        <Env intensity={0.35} />
        <Cam pos={[c.pos[0] + sh.x, c.pos[1] + sh.y, c.pos[2]]} look={c.look} fov={c.fov} />
        <hemisphereLight args={["#9cb8e8", "#0b1a0b", 0.5]} />
        <directionalLight position={[10, 30, 20]} intensity={3.2} color="#fff3dc" />
        <directionalLight position={[-20, 8, -10]} intensity={1.4} color={C.chiOrange} />
        <spotLight position={[0, 40, 0]} intensity={2500} angle={0.5} penumbra={0.8} color="#fff6e8" />
        <Field left={C.chiNavyLight} right={C.chiOrange} />
        <group position={[bearX, 0, -5]} scale={3.6}>
          <Bear phase={phase} rim={C.chiOrange} />
        </group>
        {[...Array(8)].map((_, i) => (<Chip key={i} i={i} t={t} />))}
        <LightBeam position={[-30, 45, -50]} target={[0, 0, 0]} opacity={0.09} length={80} radius={14} />
        <LightBeam position={[30, 45, -50]} target={[0, 0, 0]} opacity={0.09} length={80} radius={14} />
        <Particles t={t} count={700} area={[60, 30, 40]} center={[0, 15, 0]} color="#ffd9a8" size={0.12} fall={0.3} additive opacity={0.6} />
      </ThreeCanvas>
      <StreakHud t={t} />
    </AbsoluteFill>
  );
};

/** HUD de la racha: contador 1→8, "racha activa más larga" y playoffs. */
const StreakHud: React.FC<{ t: number }> = ({ t }) => {
  const n = CHIP_TIMES.filter((x) => t >= x + 0.25).length;
  const lastHit = CHIP_TIMES[Math.max(0, n - 1)] + 0.25;
  const bump = n > 0 ? 1 + 0.25 * (1 - prog(t, lastHit, lastHit + 0.25)) : 1;
  return (
    <>
      <Reveal t={t} a={10.15} b={17.95} style={{ top: 150, left: 70 }}>
        <Kicker>Chicago · Racha activa</Kicker>
      </Reveal>
      {t > 10.3 && (
        <div style={{ position: "absolute", top: 230, left: 60, display: "flex", alignItems: "flex-end", gap: 20 }}>
          <span style={{ fontFamily: FONT_DISPLAY, fontSize: 380, lineHeight: 0.82, color: C.yellow, transform: `scale(${bump})`, transformOrigin: "left bottom", textShadow: "0 0 60px rgba(255,214,10,0.5), 0 12px 30px rgba(0,0,0,0.7)", fontVariantNumeric: "tabular-nums", minWidth: 200 }}>{Math.max(1, n)}</span>
          <span style={{ fontFamily: FONT_COND, fontWeight: 800, fontStyle: "italic", fontSize: 76, color: "#fff", lineHeight: 0.95, paddingBottom: 30, textShadow: "0 6px 20px rgba(0,0,0,0.8)" }}>VICTORIAS<br />SEGUIDAS</span>
        </div>
      )}
      <Reveal t={t} a={cue("s3", "La")} b={cue("s3", "Y") - 0.1} style={{ top: 620, left: 60, right: 60 }}>
        <div style={{ background: "rgba(5,8,14,0.78)", borderLeft: `14px solid ${C.chiOrange}`, padding: "20px 30px 10px" }}>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 104, color: "#fff", lineHeight: 0.95 }}>LA RACHA ACTIVA <span style={{ color: C.yellow }}>MÁS LARGA</span> DE LA NFL</div>
        </div>
      </Reveal>
      <Reveal t={t} a={cue("s3", "Y")} b={17.98} style={{ top: 620, left: 60, right: 60 }}>
        <div style={{ background: "rgba(5,8,14,0.78)", borderLeft: `14px solid ${C.yellow}`, padding: "20px 30px 10px", transform: `scale(${easeOutBack(prog(t, cue("s3", "Y"), cue("s3", "Y") + 0.4)) * 0.1 + 0.9})` }}>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 112, color: "#fff", lineHeight: 0.95 }}>CON UNA VICTORIA <span style={{ color: C.yellow }}>ASEGURA PLAYOFFS</span></div>
        </div>
      </Reveal>
      {void easeInOutCubic}
    </>
  );
};
