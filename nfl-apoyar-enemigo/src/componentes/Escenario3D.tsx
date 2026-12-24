import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {useLayoutEffect, useState, useEffect} from 'react';
import {continueRender, delayRender} from 'remotion';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {Equipo} from '../data/equipos';
import {Casco, Queso, type Pose} from './Casco';

const Entorno: React.FC = () => {
  const {gl, scene} = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
  }, [gl, scene]);
  return null;
};

/** Lienzo 3D compartido. Coordenadas: ancho visible ≈ 5.6 unidades, centro (0,0). */
export const Escenario3D: React.FC<{cascos: {equipo: Equipo; pose: Pose; queso?: number}[]; top?: number; alto?: number}> = ({cascos, top = 560, alto = 760}) => {
  const [listo, setListo] = useState(false);
  const [h] = useState(() => delayRender('fuente del casco'));
  useEffect(() => {
    document.fonts.load('200px Anton', 'ABC').then(() => {
      setListo(true);
      continueRender(h);
    });
  }, [h]);
  if (!cascos.some((c) => c.pose.s > 0.001) && listo) return null;
  const dist = 12;
  const fov = 2 * Math.atan((5.6 * alto) / 1080 / 2 / dist) * (180 / Math.PI);
  return (
    <div style={{position: 'absolute', left: 0, top, width: 1080, height: alto}}>
      {listo ? (
        <ThreeCanvas key={alto} width={1080} height={alto} camera={{position: [0, 0, dist], fov, near: 1, far: 40}} gl={{antialias: true, alpha: true}}>
          <Entorno />
          <directionalLight position={[-3, 6, 7]} intensity={1.35} />
          <directionalLight position={[6, 1, -3]} intensity={1.1} />
          {cascos.map((c, i) => <Casco key={i} equipo={c.equipo} pose={c.pose}>{c.queso !== undefined ? <Queso k={c.queso} /> : null}</Casco>)}
        </ThreeCanvas>
      ) : null}
    </div>
  );
};
