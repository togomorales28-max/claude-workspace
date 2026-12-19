import React from 'react';
import {B, Plane} from './prims';
import {Fridge, Shelf} from './props';
import {signTex} from '../lib/textures';
import {rand} from '../lib/anim';

/** Interior de la tiendita de abarrotes (sin techo para que entre el sol) */
export const TiendaSet: React.FC = () => (
  <group>
    {/* piso de mosaico */}
    {Array.from({length: 12}).map((_, i) =>
      Array.from({length: 12}).map((__, j) => (
        <B key={`${i}-${j}`} p={[-6 + i + 0.5, -0.05, -5 + j + 0.5]} s={[1, 0.1, 1]} c={(i + j) % 2 ? '#e9e2d0' : '#b84a3a'} o={{variation: 0.04}} shadow={false} />
      )),
    )}
    {/* paredes */}
    <B p={[0, 2.5, -4.6]} s={[12, 5, 0.4]} c="#f6e7b0" o={{variation: 0.04}} />
    <B p={[-5.8, 2.5, 1]} s={[0.4, 5, 12]} c="#9be0c8" o={{variation: 0.04}} />
    <B p={[5.8, 2.5, 1]} s={[0.4, 5, 12]} c="#9be0c8" o={{variation: 0.04}} />
    <B p={[0, 0.5, -4.35]} s={[12, 1, 0.1]} c="#2c8a6a" />
    {/* repisas */}
    <Shelf position={[-2.4, 0, -3.9]} seed={3} w={4.2} />
    <Shelf position={[2.4, 0, -3.9]} seed={9} w={4.2} />
    <Fridge position={[-5.0, 0, 1.2]} rotation={[0, Math.PI / 2, 0]} glow={0.8} />
    <Fridge position={[-5.0, 0, 3.0]} rotation={[0, Math.PI / 2, 0]} glow={0.8} />
    {/* mostrador */}
    <B p={[0, 0.55, 0]} s={[6.4, 1.1, 1.0]} c="#7a4a2a" o={{variation: 0.08}} />
    <B p={[0, 1.14, 0]} s={[6.6, 0.08, 1.15]} c="#d9c7a0" />
    <B p={[0, 0.6, 0.51]} s={[6.0, 0.8, 0.04]} c="#c0392b" />
    <Plane p={[0, 0.62, 0.54]} s={[4.2, 0.6]} map={signTex('NO SE FÍA', {bg: '#c0392b', fg: '#ffffff', w: 512, h: 96})} />
    {/* caja registradora y frascos de dulces */}
    <group position={[1.9, 1.18, -0.05]}>
      <B p={[0, 0.25, 0]} s={[0.9, 0.5, 0.7]} c="#3a3a40" o={{metalness: 0.3}} />
      <B p={[0, 0.6, -0.2]} r={[-0.5, 0, 0]} s={[0.8, 0.35, 0.08]} c="#1a1a1a" />
      <B p={[0, 0.62, -0.17]} r={[-0.5, 0, 0]} s={[0.6, 0.2, 0.02]} c="#3aff7a" o={{tex: false, emissive: '#3aff7a', emissiveIntensity: 1}} shadow={false} />
    </group>
    {[-2.4, -1.7, -1.0].map((x, i) => (
      <group key={x} position={[x, 1.18, 0.05]}>
        <B p={[0, 0.3, 0]} s={[0.5, 0.6, 0.5]} c="#dff3ff" o={{tex: false, transparent: true, opacity: 0.45, roughness: 0.1}} />
        {Array.from({length: 6}).map((_, k) => (
          <B key={k} p={[(rand(k + i * 9) - 0.5) * 0.3, 0.08 + k * 0.07, (rand(k * 3 + i) - 0.5) * 0.3]} s={[0.1, 0.07, 0.1]} c={['#ff4a6a', '#ffd400', '#4ad0ff', '#7aff6a'][k % 4]} o={{tex: false}} />
        ))}
        <B p={[0, 0.63, 0]} s={[0.4, 0.07, 0.4]} c="#d6322b" />
      </group>
    ))}
    {/* papitas colgando */}
    {Array.from({length: 7}).map((_, i) => (
      <group key={i} position={[-3 + i * 1.0, 3.9, -1.4]}>
        <B p={[0, 0.5, 0]} s={[0.03, 1, 0.03]} c="#333" o={{tex: false}} shadow={false} />
        <B p={[0, -0.25, 0]} r={[0, 0, (rand(i) - 0.5) * 0.3]} s={[0.55, 0.75, 0.12]} c={['#ffcc00', '#ff5a1f', '#2a7fff', '#e8243a', '#3fbf4a'][i % 5]} o={{variation: 0.08}} />
      </group>
    ))}
    {/* calendario y foco */}
    <group position={[3.6, 3.0, -4.38]}>
      <B s={[1.1, 1.4, 0.04]} c="#ffffff" o={{tex: false}} />
      <B p={[0, 0.45, 0.03]} s={[1.0, 0.4, 0.02]} c="#d6322b" o={{tex: false}} />
      <Plane p={[0, 0.45, 0.05]} s={[1.0, 0.35]} map={signTex('2009', {bg: '#d6322b', fg: '#ffffff', w: 256, h: 96})} />
    </group>
    <B p={[0, 4.6, 0.5]} s={[0.04, 0.8, 0.04]} c="#222" o={{tex: false}} shadow={false} />
    <B p={[0, 4.15, 0.5]} s={[0.25, 0.3, 0.25]} c="#fff3c0" o={{tex: false, emissive: '#ffd27a', emissiveIntensity: 2.5}} shadow={false} />
    <pointLight position={[0, 3.8, 0.8]} intensity={18} distance={14} color="#ffd9a0" decay={1.6} />
  </group>
);
