import React from 'react';
import {Character, Face} from './Character';
import {npcLook} from './cast';
import {groundY, WALK_Y} from './StreetSet';
import {rand} from '../lib/anim';

/** NPCs caminando por las banquetas en rutas repetitivas */
export const Walkers: React.FC<{
  frame: number;
  count?: number;
  zMin?: number;
  zMax?: number;
  freeze?: number; // frame en que se congelan (relativo)
  lookAt?: [number, number, number];
  alert?: number;
  redEyes?: number;
  seed?: number;
  exclude?: (x: number, z: number) => boolean;
}> = ({frame, count = 14, zMin = -50, zMax = 34, freeze, lookAt, alert = 0, redEyes = 0, seed = 0, exclude}) => {
  const range = zMax - zMin;
  return (
    <>
      {Array.from({length: count}).map((_, i) => {
        const side = i % 2 ? 1 : -1;
        const dir = rand(i * 3 + seed) > 0.5 ? 1 : -1;
        const speed = 0.06; // todos a la MISMA velocidad (son NPC)
        const ff = freeze !== undefined ? Math.min(frame, freeze) : frame;
        const z = zMin + ((((rand(i * 7 + seed) * range + dir * speed * ff) % range) + range) % range);
        const x = side * (4.75 + rand(i * 5 + seed) * 1.1);
        if (exclude && exclude(x, z)) return null;
        const frozen = freeze !== undefined && frame >= freeze;
        let yaw = dir > 0 ? 0 : Math.PI;
        let headYaw = 0;
        if (frozen && lookAt) {
          const target = Math.atan2(lookAt[0] - x, lookAt[2] - z);
          const k = Math.min(1, (frame - freeze!) / 3);
          headYaw = ((target - yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          headYaw = Math.max(-1.3, Math.min(1.3, headYaw)) * k;
        }
        const face: Face = {redEyes};
        return (
          <Character
            key={i}
            look={npcLook(i + seed)}
            frame={frame}
            position={[x, groundY(z) + WALK_Y, z]}
            rotation={[0, yaw, 0]}
            pose={{walk: ff * 0.42 + i, walkAmt: frozen ? 0.5 : 1, head: [0, headYaw, 0]}}
            face={face}
            alert={alert}
            alertColor="#ff2a2a"
          />
        );
      })}
    </>
  );
};
