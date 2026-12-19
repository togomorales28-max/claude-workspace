import React from 'react';
import {B, mat, Plane} from './prims';
import {alertTex, labelTex} from '../lib/textures';
import {noise1} from '../lib/anim';

export type Look = {
  skin: string;
  shirt: string;
  sleeve?: string;
  pants: string;
  shoes: string;
  hair: string;
  hairStyle: 'spiky' | 'bald' | 'bun' | 'short' | 'long' | 'none';
  hat?: 'cap_back' | 'texana' | 'paper' | 'none';
  hatColor?: string;
  mustache?: string;
  beard?: string;
  apron?: string;
  skirt?: string;
  glasses?: boolean;
  belly?: number;
  npc?: boolean;
  hoodieStrings?: boolean;
  scale?: number;
};

export type Pose = {
  walk?: number; // fase en radianes
  walkAmt?: number; // 0..1
  armL?: [number, number, number];
  armR?: [number, number, number];
  legL?: [number, number, number];
  legR?: [number, number, number];
  head?: [number, number, number]; // pitch, yaw, roll
  body?: [number, number, number];
  bob?: number;
  squash?: number; // escala Y
};

export type Face = {
  eyeScale?: number;
  eyeOpen?: number; // 0 cerrado 1 abierto
  pupil?: [number, number];
  brow?: number; // + enojado, - preocupado
  browY?: number;
  browAsym?: number; // ceja levantada (sarcasmo)
  mouthOpen?: number;
  mouthW?: number;
  smile?: number; // -1..1
  sweat?: number; // 0..1
  blush?: number;
  redEyes?: number; // 0..1 (NPC en alerta)
  tongue?: boolean;
};

export const EXPR: Record<string, Face> = {
  neutral: {},
  smug: {browAsym: 0.12, smile: 0.6, eyeOpen: 0.75, pupil: [0.3, 0]},
  deadpan: {eyeOpen: 0.45, smile: 0, brow: 0.05, browY: -0.02},
  annoyed: {eyeOpen: 0.4, brow: 0.35, smile: -0.4},
  shocked: {eyeScale: 1.5, mouthOpen: 0.9, mouthW: 0.7, brow: -0.4, browY: 0.08},
  scared: {eyeScale: 1.35, mouthOpen: 0.35, mouthW: 0.9, brow: -0.5, browY: 0.06, smile: -0.6, sweat: 1},
  happy: {smile: 1, eyeOpen: 0.85},
  shout: {eyeScale: 1.2, mouthOpen: 1, mouthW: 1, brow: 0.45, browY: 0.04, tongue: true},
  suspicious: {eyeOpen: 0.5, brow: 0.3, pupil: [0.6, 0], browAsym: 0.1, smile: -0.2},
  confused: {browAsym: 0.18, brow: -0.15, pupil: [0, 0.5], smile: -0.3, mouthW: 0.5},
};

type Props = {
  look: Look;
  pose?: Pose;
  face?: Face;
  talk?: number; // 0..1 apertura de boca por voz
  frame?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  alert?: number; // 0..1 muestra "!"
  alertColor?: string;
  nameplate?: string;
  nameplateOpacity?: number;
  holding?: React.ReactNode; // objeto en la mano derecha
  scale?: number;
};

/** Personaje original estilo bloques con cara expresiva. */
export const Character: React.FC<Props> = ({
  look,
  pose = {},
  face = {},
  talk = 0,
  frame = 0,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  alert = 0,
  alertColor = '#ffd400',
  nameplate,
  nameplateOpacity = 1,
  holding,
  scale = 1,
}) => {
  const belly = look.belly ?? 1;
  const wAmt = pose.walkAmt ?? 0;
  const ph = pose.walk ?? 0;
  const swing = Math.sin(ph) * 0.75 * wAmt;
  const bob = (pose.bob ?? 0) + Math.abs(Math.cos(ph)) * 0.08 * wAmt;
  const add = (a?: [number, number, number], x = 0): [number, number, number] => [x + (a?.[0] ?? 0), a?.[1] ?? 0, a?.[2] ?? 0];
  const armL = add(pose.armL, -swing);
  const armR = add(pose.armR, swing);
  const legL = add(pose.legL, swing);
  const legR = add(pose.legR, -swing);
  const head = pose.head ?? [0, 0, 0];
  const body = pose.body ?? [0, 0, 0];

  // -------- cara ----------
  const npc = !!look.npc;
  const eyeS = face.eyeScale ?? 1;
  // parpadeo automatico (no en NPC: ellos no parpadean... casi)
  const blinkCycle = (frame + 17) % 97;
  const autoBlink = !npc && blinkCycle < 4 ? 0.1 : 1;
  const eyeOpen = Math.max(0.08, (face.eyeOpen ?? 1) * autoBlink);
  const pup = face.pupil ?? [0, 0];
  const mouthOpen = Math.min(1, (face.mouthOpen ?? 0) + talk);
  const mouthW = face.mouthW ?? 0.5;
  const smile = face.smile ?? 0;
  const brow = face.brow ?? 0;
  const browY = face.browY ?? 0;
  const red = face.redEyes ?? 0;
  const zF = 0.402;
  const skinDark = look.skin;

  const Eye = ({x, side}: {x: number; side: number}) => {
    if (npc) {
      return (
        <group position={[x, 0.05, zF]}>
          <B
            s={[0.11 * eyeS, 0.13 * eyeS * eyeOpen, 0.02]}
            c={red > 0.5 ? '#ff1a1a' : '#111111'}
            o={red > 0.5 ? {tex: false, emissive: '#ff0000', emissiveIntensity: 3} : {tex: false}}
            shadow={false}
          />
        </group>
      );
    }
    const asym = side > 0 ? face.browAsym ?? 0 : 0;
    return (
      <group position={[x, 0.04, zF]}>
        <B s={[0.21 * eyeS, 0.2 * eyeS * eyeOpen, 0.02]} c="#ffffff" o={{tex: false, roughness: 0.4}} shadow={false} />
        <B
          p={[pup[0] * 0.05 * eyeS, pup[1] * 0.04 * eyeS * eyeOpen, 0.012]}
          s={[0.1 * eyeS, 0.12 * eyeS * eyeOpen, 0.02]}
          c="#1b120c"
          o={{tex: false}}
          shadow={false}
        />
        {/* brillo */}
        <B p={[pup[0] * 0.05 * eyeS + 0.025, pup[1] * 0.04 * eyeS + 0.03 * eyeOpen, 0.024]} s={[0.035, 0.035 * eyeOpen, 0.01]} c="#ffffff" o={{tex: false, basic: true}} shadow={false} />
        {/* ceja */}
        <B
          p={[0, 0.16 + browY + asym + (eyeS - 1) * 0.1, 0.01]}
          r={[0, 0, side * -brow * 0.8 + (asym ? 0.15 : 0)]}
          s={[0.25, 0.06, 0.03]}
          c={look.hair === '#f2f2f2' ? '#bdbdbd' : '#1d140e'}
          o={{tex: false}}
          shadow={false}
        />
      </group>
    );
  };

  const mh = 0.04 + mouthOpen * 0.17;
  const mw = 0.12 + mouthW * 0.18;

  return (
    <group position={position} rotation={rotation} scale={scale * (look.scale ?? 1)}>
      <group position={[0, bob, 0]} scale={[1, pose.squash ?? 1, 1]} rotation={body}>
        {/* piernas */}
        <group position={[-0.18, 0.8, 0]} rotation={legL}>
          <B p={[0, -0.36, 0]} s={[0.3, 0.72, 0.32]} c={look.skirt && false ? look.skin : look.pants} />
          <B p={[0, -0.75, 0.04]} s={[0.32, 0.1, 0.4]} c={look.shoes} />
        </group>
        <group position={[0.18, 0.8, 0]} rotation={legR}>
          <B p={[0, -0.36, 0]} s={[0.3, 0.72, 0.32]} c={look.pants} />
          <B p={[0, -0.75, 0.04]} s={[0.32, 0.1, 0.4]} c={look.shoes} />
        </group>
        {/* torso */}
        <B p={[0, 1.22, 0]} s={[0.72 * belly, 0.86, 0.42 * belly]} c={look.shirt} />
        {look.skirt && <B p={[0, 0.72, 0]} s={[0.9 * belly, 0.55, 0.56 * belly]} c={look.skirt} />}
        {look.apron && <B p={[0, 1.0, 0.215 * belly + 0.01]} s={[0.56 * belly, 0.8, 0.03]} c={look.apron} />}
        {look.hoodieStrings && (
          <>
            <B p={[-0.08, 1.45, 0.22]} s={[0.035, 0.22, 0.02]} c="#f4f4f4" shadow={false} />
            <B p={[0.08, 1.45, 0.22]} s={[0.035, 0.22, 0.02]} c="#f4f4f4" shadow={false} />
            <B p={[0, 1.05, 0.215]} s={[0.4, 0.2, 0.02]} c={look.sleeve ?? look.shirt} shadow={false} />
          </>
        )}
        {/* brazos */}
        <group position={[-0.36 * belly - 0.13, 1.58, 0]} rotation={armL}>
          <B p={[0, -0.3, 0]} s={[0.26, 0.6, 0.3]} c={look.sleeve ?? look.shirt} />
          <B p={[0, -0.69, 0]} s={[0.24, 0.2, 0.28]} c={look.skin} />
        </group>
        <group position={[0.36 * belly + 0.13, 1.58, 0]} rotation={armR}>
          <B p={[0, -0.3, 0]} s={[0.26, 0.6, 0.3]} c={look.sleeve ?? look.shirt} />
          <B p={[0, -0.69, 0]} s={[0.24, 0.2, 0.28]} c={look.skin} />
          {holding && <group position={[0, -0.82, 0.1]}>{holding}</group>}
        </group>
        {/* cabeza */}
        <group position={[0, 1.65, 0]} rotation={head}>
          <group position={[0, 0.42, 0]}>
            <B s={[0.8, 0.8, 0.8]} c={look.skin} o={{variation: 0.03}} />
            <Eye x={-0.17} side={-1} />
            <Eye x={0.17} side={1} />
            {/* nariz */}
            <B p={[0, -0.07, 0.43]} s={[0.1, 0.12, 0.07]} c={skinDark} o={{variation: 0.08}} shadow={false} />
            {/* boca */}
            {npc ? (
              <B p={[0, -0.21, zF]} s={[0.22, 0.035 + mouthOpen * 0.1, 0.02]} c="#2a1410" o={{tex: false}} shadow={false} />
            ) : (
              <group position={[0, -0.21 + smile * 0.01, zF]}>
                <B s={[mw, mh, 0.02]} c="#3a1010" o={{tex: false}} shadow={false} />
                {mouthOpen > 0.25 && <B p={[0, mh / 2 - 0.022, 0.006]} s={[mw * 0.8, 0.035, 0.02]} c="#ffffff" o={{tex: false}} shadow={false} />}
                {(face.tongue || mouthOpen > 0.6) && <B p={[0, -mh / 2 + 0.03, 0.006]} s={[mw * 0.6, 0.05, 0.02]} c="#d04a5a" o={{tex: false}} shadow={false} />}
                {/* comisuras: sonrisa / mueca */}
                <B p={[-mw / 2 - 0.025, smile * 0.04, 0]} s={[0.05, 0.04, 0.02]} c="#3a1010" o={{tex: false}} shadow={false} />
                <B p={[mw / 2 + 0.025, smile * 0.04, 0]} s={[0.05, 0.04, 0.02]} c="#3a1010" o={{tex: false}} shadow={false} />
              </group>
            )}
            {look.mustache && <B p={[0, -0.14, 0.43]} s={[0.36, 0.08, 0.06]} c={look.mustache} shadow={false} />}
            {look.beard && <B p={[0, -0.33, 0.36]} s={[0.82, 0.3, 0.2]} c={look.beard} />}
            {look.glasses && (
              <>
                <B p={[-0.17, 0.04, 0.43]} s={[0.26, 0.24, 0.02]} c="#222" o={{tex: false, transparent: true, opacity: 0.35}} shadow={false} />
                <B p={[0.17, 0.04, 0.43]} s={[0.26, 0.24, 0.02]} c="#222" o={{tex: false, transparent: true, opacity: 0.35}} shadow={false} />
                <B p={[0, 0.1, 0.43]} s={[0.62, 0.04, 0.03]} c="#7a2a8a" o={{tex: false}} shadow={false} />
              </>
            )}
            {(face.blush ?? 0) > 0 && (
              <>
                <B p={[-0.27, -0.12, zF]} s={[0.12, 0.06, 0.01]} c="#e86a7a" o={{tex: false, transparent: true, opacity: face.blush}} shadow={false} />
                <B p={[0.27, -0.12, zF]} s={[0.12, 0.06, 0.01]} c="#e86a7a" o={{tex: false, transparent: true, opacity: face.blush}} shadow={false} />
              </>
            )}
            {(face.sweat ?? 0) > 0 && (
              <B
                p={[0.44, 0.2 - ((frame * 0.01) % 0.3), 0.2]}
                s={[0.08 * face.sweat!, 0.14 * face.sweat!, 0.08]}
                c="#7fd0ff"
                o={{tex: false, roughness: 0.1, emissive: '#3aa0ff', emissiveIntensity: 0.4}}
                shadow={false}
              />
            )}
            <Hair look={look} />
            <Hat look={look} />
          </group>
        </group>
        {/* indicador "!" */}
        {alert > 0 && (
          <group position={[0, 3.1 + Math.sin(frame * 0.25) * 0.05, 0]} scale={[alert, alert, alert]}>
            <Plane map={alertTex(alertColor)} s={[0.35, 0.7]} basic transparent />
          </group>
        )}
        {nameplate && nameplateOpacity > 0 && (
          <group position={[0, 3.05, 0]}>
            <Plane map={labelTex(nameplate, '#ffffff', 'rgba(10,10,20,0.78)', 640, 96)} s={[2.4, 0.36]} basic transparent opacity={nameplateOpacity} />
          </group>
        )}
      </group>
    </group>
  );
};

const Hair: React.FC<{look: Look}> = ({look}) => {
  const c = look.hair;
  switch (look.hairStyle) {
    case 'spiky':
      return (
        <group>
          <B p={[0, 0.42, -0.02]} s={[0.84, 0.12, 0.84]} c={c} />
          <B p={[0, 0.1, -0.41]} s={[0.84, 0.6, 0.06]} c={c} />
          <B p={[-0.41, 0.2, -0.05]} s={[0.06, 0.4, 0.76]} c={c} />
          <B p={[0.41, 0.2, -0.05]} s={[0.06, 0.4, 0.76]} c={c} />
          <B p={[-0.2, 0.52, 0.25]} r={[0.3, 0, 0.2]} s={[0.18, 0.16, 0.18]} c={c} />
          <B p={[0.05, 0.54, 0.3]} r={[0.4, 0, -0.1]} s={[0.18, 0.18, 0.18]} c={c} />
          <B p={[0.25, 0.5, 0.26]} r={[0.3, 0, -0.3]} s={[0.16, 0.14, 0.16]} c={c} />
          <B p={[0, 0.3, 0.4]} s={[0.8, 0.12, 0.04]} c={c} />
        </group>
      );
    case 'short':
      return (
        <group>
          <B p={[0, 0.42, -0.02]} s={[0.84, 0.1, 0.84]} c={c} />
          <B p={[0, 0.15, -0.41]} s={[0.84, 0.5, 0.06]} c={c} />
          <B p={[-0.41, 0.25, -0.05]} s={[0.06, 0.3, 0.76]} c={c} />
          <B p={[0.41, 0.25, -0.05]} s={[0.06, 0.3, 0.76]} c={c} />
          <B p={[0, 0.34, 0.4]} s={[0.8, 0.1, 0.04]} c={c} />
        </group>
      );
    case 'bald':
      return (
        <group>
          <B p={[-0.41, 0.0, -0.05]} s={[0.06, 0.3, 0.7]} c={c} />
          <B p={[0.41, 0.0, -0.05]} s={[0.06, 0.3, 0.7]} c={c} />
          <B p={[0, 0.0, -0.41]} s={[0.84, 0.3, 0.06]} c={c} />
        </group>
      );
    case 'bun':
      return (
        <group>
          <B p={[0, 0.42, -0.02]} s={[0.86, 0.14, 0.86]} c={c} />
          <B p={[0, 0.05, -0.42]} s={[0.86, 0.75, 0.08]} c={c} />
          <B p={[-0.42, 0.18, -0.04]} s={[0.08, 0.5, 0.8]} c={c} />
          <B p={[0.42, 0.18, -0.04]} s={[0.08, 0.5, 0.8]} c={c} />
          <B p={[0, 0.62, -0.18]} s={[0.4, 0.3, 0.4]} c={c} />
          <B p={[0, 0.3, 0.41]} s={[0.8, 0.14, 0.04]} c={c} />
        </group>
      );
    case 'long':
      return (
        <group>
          <B p={[0, 0.42, -0.02]} s={[0.86, 0.14, 0.86]} c={c} />
          <B p={[0, -0.15, -0.43]} s={[0.86, 1.1, 0.1]} c={c} />
          <B p={[-0.43, 0.0, -0.04]} s={[0.08, 0.8, 0.8]} c={c} />
          <B p={[0.43, 0.0, -0.04]} s={[0.08, 0.8, 0.8]} c={c} />
          <B p={[0, 0.32, 0.41]} s={[0.8, 0.12, 0.04]} c={c} />
        </group>
      );
    default:
      return null;
  }
};

const Hat: React.FC<{look: Look}> = ({look}) => {
  const c = look.hatColor ?? '#c0392b';
  switch (look.hat) {
    case 'cap_back':
      return (
        <group position={[0, 0.44, 0]}>
          <B p={[0, 0.06, 0]} s={[0.88, 0.18, 0.88]} c={c} />
          <B p={[0, 0.0, -0.58]} s={[0.6, 0.06, 0.36]} c={c} />
          <B p={[0, 0.17, 0]} s={[0.12, 0.05, 0.12]} c="#ffffff" />
        </group>
      );
    case 'texana':
      return (
        <group position={[0, 0.45, 0]}>
          <B p={[0, 0.0, 0]} s={[1.5, 0.06, 1.3]} c={c} />
          <B p={[0, 0.2, 0]} s={[0.84, 0.36, 0.84]} c={c} />
          <B p={[0, 0.06, 0]} s={[0.86, 0.08, 0.86]} c="#3b2416" />
          <B p={[0.73, 0.07, 0]} s={[0.06, 0.12, 1.3]} c={c} />
          <B p={[-0.73, 0.07, 0]} s={[0.06, 0.12, 1.3]} c={c} />
        </group>
      );
    case 'paper':
      return (
        <group position={[0, 0.48, 0]}>
          <B p={[0, 0.06, 0]} s={[0.86, 0.14, 0.86]} c={c} />
          <B p={[0, 0.2, 0]} s={[0.7, 0.14, 0.6]} c={c} />
        </group>
      );
    default:
      return null;
  }
};

/** Apertura de boca natural a partir del frame (para voz) */
export const talkAmount = (frame: number, active: boolean, robotic = false) => {
  if (!active) return 0;
  if (robotic) return (Math.floor(frame / 3) % 2) * 0.55;
  const v = noise1(frame * 0.55, 3) * 0.5 + 0.5;
  const w = noise1(frame * 0.21, 9) * 0.5 + 0.5;
  return Math.max(0, v * 0.75 + w * 0.25 - 0.18) * 1.1;
};

/** Material helper re-export */
export {mat};
