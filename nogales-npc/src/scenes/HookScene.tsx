import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {StreetSet, POST_POS, WALK_Y} from '../three/StreetSet';
import {Character, EXPR, talkAmount} from '../three/Character';
import {BETO, VAQUERO, npcLook} from '../three/cast';
import {at, end, speaking} from '../lib/timeline';
import {camAt, ramp, easeOutBack, V3, lerp, shake} from '../lib/anim';
import {Sfx, Ambience} from '../lib/sfx';
import {ComicText} from '../overlays/ComicText';
import {TitleBanner} from '../overlays/TitleBanner';

export const BETO_HOOK: V3 = [3.4, WALK_Y, 12];
const P = 40; // periodo del loop del vaquero contra el poste
const BONK_AT = 24;

/** Vaquero NPC que choca con el poste en loop (periodo P) */
export const vaqueroAt = (f: number) => {
  const t = ((f % P) + P) % P;
  const zFar = POST_POS[2] - 2.6;
  const zHit = POST_POS[2] - 0.55;
  let z: number;
  let head: V3 = [0, 0, 0];
  let walk = 0;
  let walkAmt = 0;
  let squash = 1;
  if (t < BONK_AT) {
    z = lerp(zFar, zHit, t / BONK_AT);
    walk = t * 0.42;
    walkAmt = 1;
  } else {
    const k = (t - BONK_AT) / (P - BONK_AT);
    z = lerp(zHit, zFar, Math.sin((k * Math.PI) / 2));
    head = [-0.5 * Math.exp(-k * 4), 0, 0.25 * Math.sin(k * 14) * Math.exp(-k * 3)];
    squash = 1 - 0.12 * Math.exp(-k * 10);
    walk = -k * 3;
    walkAmt = 0.4 * (1 - k);
  }
  return {pos: [POST_POS[0], WALK_Y, z] as V3, head, walk, walkAmt, squash, bonk: t >= BONK_AT && t < BONK_AT + 6};
};
export const bonkFrames = (from: number, to: number) => {
  const out: number[] = [];
  for (let f = from; f < to; f++) if (((f % P) + P) % P === BONK_AT) out.push(f);
  return out;
};

/** Plano A del gancho (reutilizado en el final para el loop). f puede ser negativo. */
export const HookShotA: React.FC<{f: number; talk: number; glitch?: number; resetFace?: number}> = ({f, talk, glitch = 0, resetFace = 0}) => {
  const v = vaqueroAt(f);
  const cam = camAt(
    [
      {f: -70, pos: [BETO_HOOK[0] + 1.0, 2.6, BETO_HOOK[2] + 6.8], look: [BETO_HOOK[0] + 0.55, 2.15, BETO_HOOK[2] - 3], fov: 46},
      {f: 0, pos: [BETO_HOOK[0] + 0.9, 2.5, BETO_HOOK[2] + 4.6], look: [BETO_HOOK[0] + 0.5, 2.1, BETO_HOOK[2] - 3], fov: 46},
      {f: 70, pos: [BETO_HOOK[0] + 0.85, 2.48, BETO_HOOK[2] + 4.0], look: [BETO_HOOK[0] + 0.5, 2.1, BETO_HOOK[2] - 3], fov: 46},
    ],
    f,
    (t) => t,
  );
  // Beto mira de reojo al vaquero cuando choca
  const tB = ((f % P) + P) % P;
  const glance = tB >= BONK_AT - 2 && tB < BONK_AT + 12 ? 1 : 0;
  const face = {
    ...EXPR.deadpan,
    pupil: [glance ? 1 : 0, 0] as [number, number],
    browAsym: glance ? 0.12 : 0.04,
    eyeOpen: resetFace ? 1 : EXPR.deadpan.eyeOpen,
  };
  return (
    <Stage cam={cam} sky="day" sun={[30, 38, 30]} shadowCenter={[BETO_HOOK[0], 0, BETO_HOOK[2] - 4]} shadowSize={14} glitch={glitch}>
      <StreetSet frame={f + 1000} />
      <Character look={BETO} frame={f} position={BETO_HOOK} rotation={[0, 0.12, 0]} face={face} talk={talk} pose={{head: [0.05, glance * 0.15, 0], armL: [0.1, 0, 0.08], armR: [0.1, 0, -0.08]}} />
      <Character
        look={VAQUERO}
        frame={f}
        position={v.pos}
        pose={{walk: v.walk, walkAmt: v.walkAmt, head: v.head, squash: v.squash}}
        face={v.bonk ? {eyeScale: 0.7} : {}}
      />
      <Character look={npcLook(1)} frame={f} position={[-5.2, WALK_Y, 2 + ((f * 0.05) % 10)]} pose={{walk: f * 0.4, walkAmt: 1}} />
    </Stage>
  );
};

export const HookScene: React.FC = () => {
  const f = useCurrentFrame();
  const talk = talkAmount(f, speaking('hook', f, 'beto'));
  const cutB = at('n01') + 62;
  const cutC = at('n02') - 2;
  const mirenF = end('n02') - 16;

  let content: React.ReactNode;
  if (f < cutB) {
    content = <HookShotA f={f} talk={talk} />;
  } else if (f < cutC) {
    // Plano B: el vaquero vs el poste, zoom comico en cada golpe
    const v = vaqueroAt(f);
    const lf = f - cutB;
    const bonks = bonkFrames(cutB, cutC);
    const lastBonk = bonks.filter((b) => b <= f).pop() ?? -100;
    const punch = Math.exp(-(f - lastBonk) / 6) * (f >= lastBonk ? 1 : 0);
    const sh = shake(f, punch * 0.08);
    const cam = {
      pos: [2.2 + lf * 0.008 + sh[0], 2.5 + sh[1], POST_POS[2] + 3.4 - lf * 0.012] as V3,
      look: [POST_POS[0] - 0.1, 1.9, POST_POS[2] - 1.0] as V3,
      fov: 44 - punch * 12,
    };
    content = (
      <Stage cam={cam} sky="day" sun={[30, 38, 30]} shadowCenter={[POST_POS[0], 0, POST_POS[2]]} shadowSize={12}>
        <StreetSet frame={f + 1000} />
        <Character look={VAQUERO} frame={f} position={v.pos} pose={{walk: v.walk, walkAmt: v.walkAmt, head: v.head, squash: v.squash}} face={v.bonk ? {eyeScale: 0.7} : {}} />
        <Character look={BETO} frame={f} position={BETO_HOOK} face={EXPR.deadpan} />
      </Stage>
    );
  } else {
    // Plano C: Beto a la camara, "no estoy loco. Miren."
    const lf = f - cutC;
    const whip = ramp(f, mirenF, mirenF + 12, (t) => t * t);
    const point = ramp(f, cutC + 30, cutC + 40, easeOutBack);
    const cam = {
      pos: [BETO_HOOK[0] - 0.6 - lf * 0.004, 2.0, BETO_HOOK[2] + 4.3 - lf * 0.01] as V3,
      look: [BETO_HOOK[0] - 0.2 - whip * 3, 1.8 + whip * 7, BETO_HOOK[2] - whip * 30] as V3,
      fov: 38,
      roll: whip * 0.3,
    };
    content = (
      <Stage cam={cam} sky="day" sun={[30, 38, 30]} shadowCenter={[BETO_HOOK[0], 0, BETO_HOOK[2] - 3]} shadowSize={14}>
        <StreetSet frame={f + 1000} />
        <Character
          look={BETO}
          frame={f}
          position={BETO_HOOK}
          rotation={[0, -0.2, 0]}
          talk={talk}
          face={lf < 30 ? {...EXPR.smug, pupil: [0, 0]} : {...EXPR.suspicious, pupil: [-0.8, 0]}}
          pose={{
            head: [0, -0.1 - point * 0.3, 0.05],
            armR: [-point * 1.4, 0, -point * 0.5],
            armL: [-0.3, 0, 0.3],
            body: [0, 0, 0],
          }}
        />
        <Character look={VAQUERO} frame={f} position={vaqueroAt(f).pos} pose={{walk: vaqueroAt(f).walk, walkAmt: vaqueroAt(f).walkAmt, head: vaqueroAt(f).head}} />
      </Stage>
    );
  }

  const bonksAll = bonkFrames(0, cutC + 40);
  return (
    <>
      {content}
      {f < 80 && <TitleBanner f={f} />}
      {f >= cutB && f < cutC && bonkFrames(cutB, cutC).map((b) => <ComicText key={b} f={f} at={b} text="¡BONK!" x={0.62} y={0.32} color="#ffd400" />)}
      {bonksAll.map((b) => (
        <Sfx key={b} at={b} name="bonk" volume={b >= cutB && b < cutC ? 0.9 : 0.35} />
      ))}
      <Sfx at={cutB - 2} name="zoom" volume={0.5} />
      <Sfx at={mirenF} name="whoosh" volume={0.9} />
      <Ambience dur={400} name="city" volume={0.35} />
    </>
  );
};
