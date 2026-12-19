import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Stage} from '../three/Stage';
import {StreetSet, WALK_Y} from '../three/StreetSet';
import {Character, EXPR, talkAmount} from '../three/Character';
import {BETO, DOGOS} from '../three/cast';
import {DogoCart, Coin} from '../three/props';
import {B} from '../three/prims';
import {at, end, sceneLen, speaking} from '../lib/timeline';
import {camAt, lerp, ramp, V3, easeOutBack} from '../lib/anim';
import {Sfx, Ambience} from '../lib/sfx';
import {FloatTag} from '../overlays/GameUI';

const Z0 = -3;
const SPEED = 0.055;
const MX = -5.0;

/** Marcadores de ruta tipo videojuego sobre la banqueta */
const RouteMarks: React.FC<{f: number; z0: number}> = ({f, z0}) => (
  <>
    {Array.from({length: 14}).map((_, i) => {
      const z = z0 + i * 1.2;
      const pulse = 0.5 + 0.5 * Math.sin(f * 0.3 - i * 0.6);
      return <B key={i} p={[MX, WALK_Y + 0.03, z]} s={[0.35, 0.04, 0.6]} c="#ffd400" o={{tex: false, emissive: '#ffb000', emissiveIntensity: 0.6 + pulse}} shadow={false} />;
    })}
  </>
);

export const DogosScene: React.FC = () => {
  const f = useCurrentFrame();
  const len = sceneLen('dogos');
  const talk = talkAmount(f, speaking('dogos', f, 'beto'));
  const sB = at('n07') - 3;
  const sC = at('n08') - 3;
  const sD = at('n09') - 8;
  const hideA = sB + 8;
  const hideB = sB + 40;

  const mz = Z0 + SPEED * f; // el senor NUNCA cambia su paso
  const walkPh = f * 0.42;
  const stashZ = Z0 + SPEED * hideA + 1.9;
  const hideT = ramp(f, hideA, hideB, (t) => t);
  // carrito: va frente al senor hasta que Beto se lo lleva a la calle
  const cartPos: V3 = f < hideA ? [MX, WALK_Y, mz + 1.9] : [lerp(MX, -1.6, hideT), hideT > 0.15 ? 0 : WALK_Y, stashZ + hideT * 1.5];
  // Beto: escondido junto al carro estacionado, luego jala el carrito
  const betoPos: V3 = f < hideA ? [-2.3, 0, stashZ + 0.2] : [cartPos[0] + 1.2, 0, cartPos[2] + 0.3];
  const tiptoe = f >= hideA && f < hideB;

  // D: el senor se "teletransporta" a Beto para cobrar
  const inD = f >= sD;
  const manPos: V3 = inD ? [betoPos[0] + 1.5, 0, betoPos[2]] : [MX, WALK_Y, mz];
  const manRot = inD ? -Math.PI / 2 : 0;
  const reach = inD ? ramp(f, sD + 4, sD + 10, easeOutBack) : 0;
  const pushArms: V3 = [-1.25, 0, 0]; // brazos empujando el carrito (aunque ya no este)

  const scene = (cam: {pos: V3; look: V3; fov?: number; roll?: number}, glitch = 0) => (
    <Stage cam={cam} sky="day" sun={[30, 40, 28]} shadowCenter={[-3.5, 0, mz + 2]} shadowSize={16} glitch={glitch}>
      <StreetSet frame={f + 4000} cars={false} />
      {!inD && <RouteMarks f={f} z0={mz + 3.5} />}
      <Character
        look={DOGOS}
        frame={f}
        position={manPos}
        rotation={[0, manRot, 0]}
        pose={
          inD
            ? {armR: [-reach * 1.4, 0, 0], armL: [0, 0, 0.1], head: [0, 0, 0]}
            : {walk: walkPh, walkAmt: 0.55, armL: pushArms, armR: pushArms}
        }
        face={{smile: 0.4}}
      />
      <DogoCart position={cartPos} steam={1} />
      {f >= sB && <Character
        look={BETO}
        frame={f}
        position={betoPos}
        rotation={[0, inD ? Math.PI / 2 : f < hideA ? -0.6 : -Math.PI / 2 + 0.3, 0]}
        talk={talk}
        face={inD ? (f > sD + 22 ? EXPR.annoyed : EXPR.shocked) : tiptoe ? EXPR.smug : EXPR.suspicious}
        pose={
          tiptoe
            ? {walk: f * 0.8, walkAmt: 0.7, armL: [-1.2, 0, 0], armR: [-1.2, 0, 0], body: [0.25, 0, 0], bob: 0.1}
            : inD
              ? {armR: [-ramp(f, sD + 18, sD + 24) * 1.1, 0, 0]}
              : {body: [0.15, 0, 0]}
        }
        holding={inD && f > sD + 20 && f < sD + 34 ? <Coin spin={f * 0.4} /> : undefined}
      />}
      {/* carro estacionado donde se esconde Beto */}
      <group position={[-2.2, 0, stashZ - 5.5]} visible={f >= sB}>
        <B p={[0, 0.95, 0]} s={[2.1, 0.75, 4.4]} c="#7a8cf0" o={{roughness: 0.35, metalness: 0.25}} />
        <B p={[0, 1.65, -0.2]} s={[1.9, 0.7, 2.3]} c="#7a8cf0" o={{roughness: 0.35, metalness: 0.25}} />
        <B p={[0, 0.45, 1.5]} s={[2.2, 0.9, 0.9]} c="#1a1a1a" />
        <B p={[0, 0.45, -1.5]} s={[2.2, 0.9, 0.9]} c="#1a1a1a" />
      </group>
    </Stage>
  );

  let content: React.ReactNode;
  if (f < sB) {
    // A: travelling lateral siguiendo la ruta
    content = scene({pos: [-0.6, 2.3, mz + 6.8], look: [MX + 0.2, 1.5, mz + 1.2], fov: 42});
  } else if (f < sC) {
    // B: plano picado, Beto se roba el carrito de puntitas
    const lf = f - sB;
    content = scene(
      camAt(
        [
          {f: 0, pos: [2.5, 8.5, stashZ + 9], look: [-3, 0.8, stashZ], fov: 40},
          {f: sC - sB, pos: [2.0, 7.5, stashZ + 7.5], look: [-3, 0.8, stashZ + 1], fov: 38},
        ],
        lf,
      ),
    );
  } else if (f < sD) {
    // C: de frente al senor, que sigue empujando la nada
    const lf = f - sC;
    content = scene({pos: [MX + 1.4, 2.1, mz + 7.0], look: [MX, 1.3, mz], fov: 38 - ramp(lf, 0, 30) * 5});
  } else {
    // D: cobro
    const lf = f - sD;
    content = scene(
      {pos: [betoPos[0] + 0.75, 2.4, betoPos[2] + 5.2 - lf * 0.01], look: [betoPos[0] + 0.75, 1.9, betoPos[2]], fov: 38},
      lf < 4 ? 0.7 : 0,
    );
  }

  return (
    <>
      {content}
      {f < sB && <FloatTag f={f} from={14} to={sB} x={0.5} y={0.2} text="RUTA DIARIA x 9,999" color="#ffd400" />}
      {f >= sD && <FloatTag f={f} from={sD + 10} x={0.62} y={0.3} text="-$35" color="#ff4a4a" size={64} />}
      <Sfx at={hideA} name="whoosh" volume={0.4} />
      <Sfx at={sC + 6} name="zoom" volume={0.4} />
      <Sfx at={sD} name="teleport" volume={0.6} />
      <Sfx at={sD} name="glitch1" volume={0.4} />
      <Sfx at={sD + 10} name="ding" volume={0.7} />
      {Array.from({length: Math.floor(len / 12)}).map((_, i) => (i * 12 < sD ? <Sfx key={i} at={i * 12} name="step" volume={0.18} /> : null))}
      <Ambience dur={len} name="city" volume={0.3} />
    </>
  );
};
