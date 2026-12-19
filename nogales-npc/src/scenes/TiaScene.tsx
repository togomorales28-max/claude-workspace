import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {StreetSet, TIA_LOT, HOUSE_X, WALK_Y} from '../three/StreetSet';
import {houseDoorX, Plate} from '../three/props';
import {Character, EXPR, talkAmount, Face, Pose} from '../three/Character';
import {BETO, TIA} from '../three/cast';
import {at, end, sceneLen, speaking} from '../lib/timeline';
import {camAt, lerp, ramp, V3, easeOutBack, shake} from '../lib/anim';
import {Sfx, Ambience} from '../lib/sfx';
import {QuestPopup} from '../overlays/GameUI';

const DOOR_Z = TIA_LOT.z - houseDoorX(TIA_LOT.seed, TIA_LOT.w);
const BETO_END: V3 = [-4.2, WALK_Y, DOOR_Z + 1.4];
const TIA_DOOR: V3 = [-HOUSE_X + 1.2, WALK_Y, DOOR_Z];

/** Animacion identica de la tia en cada "¿Ya comiste?" (lt = frames desde la linea) */
const tiaPose = (lt: number): {pose: Pose; face: Face; talk: number} => {
  const k = Math.max(0, lt);
  const lean = Math.min(1, k / 5);
  return {
    pose: {
      body: [0.18 * lean, 0, 0],
      armR: [-1.45 * lean, 0, -0.1],
      armL: [-0.4 * lean, 0, 0.6 * lean],
      head: [0.1 * Math.sin(k * 0.5), 0, 0.08 * Math.sin(k * 0.25)],
    },
    face: {...EXPR.happy, smile: 1, eyeScale: 1.2},
    talk: lt >= 0 && lt < 38 ? talkAmount(k, true, true) : 0,
  };
};

export const TiaScene: React.FC = () => {
  const f = useCurrentFrame();
  const len = sceneLen('tia');
  const betoTalk = talkAmount(f, speaking('tia', f, 'beto'));
  const sB = at('t01') - 6;
  const sC = at('b03') - 2;
  const sD = at('t02') - 3;
  const sE = at('n13') - 2;

  const walkT = ramp(f, 0, sB - 14, (t) => t);
  const betoPos: V3 = f < sB ? [lerp(-4.6, BETO_END[0], walkT), WALK_Y, lerp(DOOR_Z + 9, BETO_END[2], walkT)] : BETO_END;
  const betoRot = f < sB - 14 ? Math.PI : lerp(Math.PI, Math.PI * 1.5, ramp(f, sB - 14, sB - 6));
  const door = ramp(f, sB, sB + 4, easeOutBack);

  // tia: en la puerta (t01) y luego "teletransportada" junto a Beto (t02)
  const tiaPos: V3 = f < sD ? TIA_DOOR : [BETO_END[0] + 0.2, WALK_Y, BETO_END[2] - 1.5];
  const tiaRot = f < sD ? Math.PI / 2 : 0;
  const tiaLt = f < sC ? f - at('t01') : f >= at('t02') && f < sE ? f - at('t02') : -1;
  const tp = tiaPose(tiaLt);

  // clones de la tia durante "todas las misiones"
  const clones: {pos: V3; rot: number; t: number}[] = [
    {pos: [-2.4, 0, BETO_END[2] + 1.4], rot: -Math.PI / 2 - 0.4, t: sE + 10},
    {pos: [-3.0, 0, BETO_END[2] - 2.6], rot: -0.6, t: sE + 18},
    {pos: [-5.4, WALK_Y, BETO_END[2] + 2.4], rot: Math.PI - 0.5, t: sE + 26},
    {pos: [-1.8, 0, BETO_END[2] - 0.6], rot: -Math.PI / 2, t: sE + 34},
  ];

  const world = (cam: {pos: V3; look: V3; fov?: number; roll?: number}, glitch = 0, betoFace: Face = EXPR.neutral, betoPose: Pose = {}) => (
    <Stage cam={cam} sky="day" sun={[30, 36, 30]} shadowCenter={[-4.5, 0, DOOR_Z]} shadowSize={12} glitch={glitch}>
      <StreetSet frame={f + 6000} doorOpenTia={f >= sB ? door : 0} />
      {f >= sB && <Character look={TIA} frame={f} position={tiaPos} rotation={[0, tiaRot, 0]} pose={tp.pose} face={tp.face} talk={tp.talk} holding={<Plate />} />}
      <Character
        look={BETO}
        frame={f}
        position={betoPos}
        rotation={[0, betoRot, 0]}
        talk={betoTalk}
        face={betoFace}
        pose={f < sB - 14 ? {walk: f * 0.42, walkAmt: 1, ...betoPose} : betoPose}
      />
      {f >= sE &&
        clones.map((c, i) =>
          f >= c.t ? (
            <Character
              key={i}
              look={TIA}
              frame={f}
              position={c.pos}
              rotation={[0, c.rot, 0]}
              pose={tiaPose(f - c.t).pose}
              face={tiaPose(f - c.t).face}
              talk={tiaPose((f - c.t) % 38).talk}
              holding={<Plate />}
              scale={ramp(f, c.t, c.t + 5, easeOutBack)}
            />
          ) : null,
        )}
    </Stage>
  );

  let content: React.ReactNode;
  if (f < sB) {
    // A: Beto camina hacia la casa rosa, hablando a camara
    content = world(
      {pos: [betoPos[0] + 1.3, 2.45, betoPos[2] - 4.6], look: [betoPos[0] - 0.2, 2.0, betoPos[2]], fov: 38},
      0,
      {...EXPR.deadpan, pupil: [0, 0]},
    );
  } else if (f < sC) {
    // B: la puerta se abre de golpe, zoom a la tia
    const lf = f - sB;
    const z = ramp(lf, 2, 9, easeOutBack);
    const sh = shake(f, Math.exp(-lf / 6) * 0.1);
    content = world(
      {pos: [-0.9 + sh[0], 2.5 + sh[1], DOOR_Z - 0.3], look: [TIA_DOOR[0] + 0.2, 2.25, DOOR_Z + 0.35], fov: 44 - z * 8},
      0,
      EXPR.shocked,
    );
  } else if (f < sD) {
    // C: "Si, tia" - Beto con sonrisa forzada
    content = world(
      {pos: [-6.4, 2.55, DOOR_Z + 4.3], look: [BETO_END[0] - 0.1, 2.1, BETO_END[2]], fov: 40},
      0,
      {...EXPR.happy, smile: 0.5, eyeOpen: 0.6, browAsym: 0.08},
      {head: [0.15 * Math.max(0, Math.sin((f - sC) * 0.4)), 0, 0]},
    );
  } else if (f < sE) {
    // D: la tia aparece del otro lado (teletransporte)
    const lf = f - sD;
    content = world(
      {pos: [1.6, 2.5, BETO_END[2] - 0.65], look: [-4.3, 2.0, BETO_END[2] - 0.65], fov: 40},
      lf < 6 ? 0.85 : 0,
      lf < 4 ? EXPR.neutral : EXPR.scared,
      {head: [0, -0.7 * ramp(lf, 4, 8), 0], body: [-0.1, 0, 0]},
    );
  } else {
    // E: clones de la tia: misiones infinitas
    const lf = f - sE;
    content = world(
      camAt(
        [
          {f: 0, pos: [-0.5, 3.0, BETO_END[2] + 5.0], look: [-4.0, 1.6, BETO_END[2] - 0.4], fov: 40},
          {f: len - sE, pos: [1.6, 6.8, BETO_END[2] + 7.5], look: [-4.0, 1.2, BETO_END[2] - 0.4], fov: 42},
        ],
        lf,
      ),
      0,
      {...EXPR.deadpan, eyeOpen: 0.3, pupil: [0, 0]},
      {head: [0, 0.9, 0]},
    );
  }

  return (
    <>
      {content}
      <QuestPopup f={f} from={sE + 6} to={len} title="¡NUEVA MISIÓN!" lines={['> ¿YA COMISTE?  (47/47)', '> COMER OTRA VEZ', '> LLEVARSE UN TÓPER']} />
      <Sfx at={sB} name="door" volume={0.9} />
      <Sfx at={sB} name="whoosh" volume={0.6} />
      <Sfx at={sB + 2} name="zoom" volume={0.5} />
      <Sfx at={sD} name="teleport" volume={0.7} />
      <Sfx at={sD} name="glitch2" volume={0.5} />
      <Sfx at={sE + 6} name="pop" volume={0.6} />
      {clones.map((c) => (
        <Sfx key={c.t} at={c.t} name="teleport" volume={0.35} rate={1.2} />
      ))}
      {Array.from({length: 6}).map((_, i) => (
        <Sfx key={i} at={i * 10} name="step" volume={0.2} />
      ))}
      <Ambience dur={len} name="city" volume={0.3} />
    </>
  );
};
