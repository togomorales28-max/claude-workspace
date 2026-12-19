import React, { useMemo } from "react";
import * as THREE from "three";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import bebas from "../data/bebas.typeface.json";

const font = new FontLoader().parse(bebas as any);

/** Texto 3D extruido y biselado (Bebas Neue), centrado en su origen. */
export const Text3D: React.FC<{ text: string; size?: number; depth?: number; material: THREE.Material; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number | [number, number, number] }> = ({ text, size = 1, depth = 0.25, material, position, rotation, scale = 1 }) => {
  const geo = useMemo(() => {
    const g = new TextGeometry(text, { font, size, depth, curveSegments: 6, bevelEnabled: true, bevelThickness: depth * 0.25, bevelSize: size * 0.025, bevelSegments: 3 });
    g.computeBoundingBox(); const b = g.boundingBox!;
    g.translate(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, -(b.max.z + b.min.z) / 2);
    return g;
  }, [text, size, depth]);
  return <mesh geometry={geo} material={material} position={position} rotation={rotation} scale={scale} />;
};
