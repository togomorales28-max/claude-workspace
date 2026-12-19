import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {StreetSet, TIENDA_LOT, HOUSE_X, WALK_Y} from '../three/StreetSet';
import {houseDoorX} from '../three/props';
import {TiendaSet} from '../three/TiendaSet';
import {Character, EXPR, talkAmount, Face} from '../three/Character';
import {BETO, CHUY} from '../three/cast';
import {at, end, sceneLen, speaking} from '../lib/timeline';
import {camAt, lerp, ramp, V3, easeOutBack} from '../lib/anim';
import {Sfx, Ambience} from '../lib/sfx';
import {FloatTag} from '../overlays/GameUI';

const DOOR_Z = TIENDA_LOT.z + houseDoorX(TIENDA_LOT.seed, TIENDA_LOT.w);
const CHUY_POS: V3 = [0, 0, -1.0];
const BETO_POS: V3 = [1.1, 0, 1.9];

/** Animacion IDENTICA de Don Chuy cada vez que dice su linea (lt = frames desde que empieza) */
const chuyPose = (lt: number) => {
  const k = Math.max(0, lt);
  const tilt = Math.sin(k * 0.35) * 0.06;
  return {
    pose: {
      head: [-0.05, 0, tilt] as V3,
      armR: [-0.6 - Math.sin(k * 0.35) * 0.1, 0, -0.2] as V3,
      armL: [-0.15, 0, 0.1] as V3,
      bob: Math.abs(Math.sin(k * 0.35)) * 0.03,
    },
    face: {smile: 0.7, eyeScale: 1.1} as Face,
    talk: lt >= 0 && lt < 46 ? talkAmount(k, true, true) : 0,
  };
};

const Interior: React.FC<{cam: {pos: V3; look: V3; fov?: number; roll?: number}; f: number; chuyLt: number; beto: {face: Face; talk: number; head?: V3; armR?: V3; rot?: number}; glitch?: number}> = ({
  cam,
  f,
  chuyLt,
  beto,
  glitch,
}) => {
  const c = chuyPose(chuyLt);
  return (
    <Stage cam={cam} sky="interior" sun={[10, 40, 18]} shadowCenter={[0, 0, 0]} shadowSize={8} glitch={glitch} vignette={0.75}>
      <TiendaSet />
      <Character look={CHUY} frame={f} position={CHUY_POS} pose={c.pose} face={c.face} talk={c.talk} />
      <Character look={BETO} frame={f} position={BETO_POS} rotation={[0, Math.PI + (beto.rot ?? 0), 0]} face={beto.face} talk={beto.talk} pose={{head: beto.head, armR: beto.armR}} />
    </Stage>
  );
};

export const TiendaScene: React.FC = () => {
  const f = useCurrentFrame();
  const len = sceneLen('tienda');
  const betoTalk = talkAmount(f, speaking('tienda', f, 'beto'));
  const cB = at('n05') + 54;
  const c1 = at('c01');
  const b1 = at('b01') - 2;
  const c2 = at('c02');
  const b2 = at('b02') - 4;
  const c3 = at('c03');
  const cr = at('crickets1');

  // plano "contraplano" de Chuy, identico en c01/c02/c03
  const chuyShot = (lt: number, zoom = 0) => ({
    pos: [-1.3, 2.55, 3.6] as V3,
    look: [0, 2.15, CHUY_POS[2]] as V3,
    fov: 28 - zoom * 13,
  });

  let content: React.ReactNode;
  if (f < cB) {
    // Exterior: Beto llega a la tiendita
    const walkT = ramp(f, 0, cB - 8, (t) => t);
    const bz = lerp(DOOR_Z + 7, DOOR_Z + 0.6, walkT);
    const bx = lerp(4.8, 5.8, walkT);
    const cam = camAt(
      [
        {f: 0, pos: [-1.5, 2.0, DOOR_Z + 10], look: [HOUSE_X, 3.4, DOOR_Z], fov: 44},
        {f: cB, pos: [1.5, 2.6, DOOR_Z + 5.5], look: [HOUSE_X, 3.0, DOOR_Z], fov: 40},
      ],
      f,
    );
    content = (
      <Stage cam={cam} sky="day" sun={[30, 38, 30]} shadowCenter={[HOUSE_X, 0, DOOR_Z]} shadowSize={14}>
        <StreetSet frame={f + 3000} doorOpenTienda={ramp(f, cB - 20, cB - 8)} />
        <Character look={BETO} frame={f} position={[bx, WALK_Y, bz]} rotation={[0, Math.PI - 0.15, 0]} pose={{walk: f * 0.42, walkAmt: walkT < 1 ? 1 : 0}} talk={betoTalk} face={EXPR.smug} />
      </Stage>
    );
  } else if (f < c1) {
    // Presentacion de Don Chuy
    const lf = f - cB;
    content = (
      <Interior
        cam={camAt(
          [
            {f: 0, pos: [3.4, 2.8, 5.8], look: [0, 1.9, -1], fov: 40},
            {f: c1 - cB, pos: [2.2, 2.6, 4.6], look: [0, 2.1, -1], fov: 36},
          ],
          lf,
        )}
        f={f}
        chuyLt={-1}
        beto={{face: EXPR.neutral, talk: betoTalk}}
      />
    );
  } else if (f < b1) {
    content = <Interior cam={chuyShot(f - c1)} f={f} chuyLt={f - c1} beto={{face: EXPR.neutral, talk: 0}} />;
  } else if (f < c2) {
    // Beto: "una coca"
    const lf = f - b1;
    content = (
      <Interior
        cam={{pos: [-0.9, 2.5, -1.1], look: [BETO_POS[0], 2.15, BETO_POS[2]], fov: 30}}
        f={f}
        chuyLt={-1}
        beto={{face: EXPR.happy, talk: betoTalk, armR: [-ramp(lf, 2, 8, easeOutBack) * 1.2, 0, 0.3], head: [0, 0.1, 0]}}
      />
    );
  } else if (f < b2) {
    content = <Interior cam={chuyShot(f - c2)} f={f} chuyLt={f - c2} beto={{face: EXPR.neutral, talk: 0}} glitch={f - c2 < 4 ? 0.35 : 0} />;
  } else if (f < c3) {
    // Beto mas fastidiado, se gira lentamente hacia la camara
    const lf = f - b2;
    const turn = ramp(lf, 18, 40);
    content = (
      <Interior
        cam={{pos: [-0.5 + lf * 0.004, 2.45, -0.9 + lf * 0.006], look: [BETO_POS[0], 2.15, BETO_POS[2]], fov: 27}}
        f={f}
        chuyLt={-1}
        beto={{face: {...EXPR.annoyed, pupil: [turn * -0.6, 0]}, talk: betoTalk, head: [0, -turn * 0.4, 0], rot: turn * 0.2}}
      />
    );
  } else if (f < cr) {
    const zoom = ramp(f, c3, c3 + 12, (t) => t);
    content = <Interior cam={chuyShot(f - c3, zoom)} f={f} chuyLt={f - c3} beto={{face: EXPR.annoyed, talk: 0}} glitch={f - c3 < 5 ? 0.5 : 0} />;
  } else {
    // Pausa incomoda: plano simetrico, Beto mira a camara
    const lf = f - cr;
    content = (
      <Interior
        cam={{pos: [2.1 - lf * 0.003, 3.9 - lf * 0.004, -3.7], look: [0.7, 1.7, 0.9], fov: 46}}
        f={f}
        chuyLt={-1}
        beto={{face: {...EXPR.deadpan, pupil: [0, ramp(lf, 8, 14) * 0.6]}, talk: 0, head: [-0.22 * ramp(lf, 8, 14), 0, 0], rot: -0.2}}
      />
    );
  }

  return (
    <>
      {content}
      {f >= cB && f < c1 && <FloatTag f={f} from={cB + 8} x={0.5} y={0.22} text="DON CHUY · DIÁLOGOS: 1" color="#ffd400" />}
      <Sfx at={cB - 14} name="door" volume={0.6} />
      <Sfx at={cB + 8} name="pop" volume={0.5} />
      <Sfx at={c2} name="glitch1" volume={0.45} />
      <Sfx at={c3} name="glitch2" volume={0.5} />
      <Sfx at={c3} name="zoom" volume={0.6} />
      <Sfx at={cr - 4} name="scratch" volume={0.55} />
      <Sfx at={cr + 2} name="crickets" volume={0.75} />
      <Ambience dur={cB} name="city" volume={0.3} />
      <Ambience from={cB} dur={len - cB} name="city" volume={0.08} />
    </>
  );
};
