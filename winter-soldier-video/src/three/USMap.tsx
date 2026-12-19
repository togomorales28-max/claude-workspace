import React, { useMemo } from "react";
import * as THREE from "three";
import { geoAlbers, geoPath } from "d3-geo";
import { feature, merge, mesh } from "topojson-client";
// @ts-ignore json
import us from "us-atlas/states-10m.json";

const EXCLUDE = new Set(["02", "15", "72", "78", "60", "66", "69"]); // AK, HI y territorios
const proj = geoAlbers().scale(1300).translate([0, 0]);
const SCALE = 1 / 52; // píxeles proyectados → unidades 3D

export const projectLL = (lon: number, lat: number): [number, number] => {
  const p = proj([lon, lat])!; return [p[0] * SCALE, -p[1] * SCALE];
};
export const CITIES = {
  chicago: projectLL(-87.63, 41.88),
  buffalo: projectLL(-78.88, 42.89),
};

/** Ring geográfico → puntos 2D proyectados */
const ringPts = (ring: number[][]) => ring.filter((_, i) => i % 2 === 0).map(([lo, la]) => { const [x, y] = projectLL(lo, la); return new THREE.Vector2(x, y); });

export const USMap: React.FC<{ glow?: number }> = ({ glow = 1 }) => {
  const { geo, borders, outline } = useMemo(() => {
    const topo = us as any;
    const geoms = topo.objects.states.geometries.filter((g: any) => !EXCLUDE.has(g.id));
    const nation = merge(topo, geoms) as any;
    const shapes: THREE.Shape[] = [];
    for (const poly of nation.coordinates as number[][][][]) {
      const outer = ringPts(poly[0]); if (outer.length < 8) continue;
      const s = new THREE.Shape(outer);
      poly.slice(1).forEach((h) => s.holes.push(new THREE.Path(ringPts(h))));
      shapes.push(s);
    }
    const geo = new THREE.ExtrudeGeometry(shapes, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 });
    // fronteras entre estados (líneas finas)
    const m = mesh(topo, { type: "GeometryCollection", geometries: geoms } as any, (a: any, b: any) => a !== b) as any;
    const pts: number[] = [];
    for (const line of m.coordinates as number[][][]) for (let i = 0; i < line.length - 1; i++) {
      const a = projectLL(line[i][0], line[i][1]), b = projectLL(line[i + 1][0], line[i + 1][1]);
      pts.push(a[0], a[1], 0.42, b[0], b[1], 0.42);
    }
    const borders = new THREE.BufferGeometry(); borders.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const op: number[] = [];
    for (const poly of nation.coordinates as number[][][][]) { const r = poly[0]; for (let i = 0; i < r.length - 1; i++) {
      const a = projectLL(r[i][0], r[i][1]), b = projectLL(r[i + 1][0], r[i + 1][1]); op.push(a[0], a[1], 0.43, b[0], b[1], 0.43); } }
    const outline = new THREE.BufferGeometry(); outline.setAttribute("position", new THREE.Float32BufferAttribute(op, 3));
    void feature; void geoPath;
    return { geo, borders, outline };
  }, []);
  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial color="#0e1a30" metalness={0.3} roughness={0.55} emissive="#0a1d44" emissiveIntensity={0.7} envMapIntensity={0.15} />
      </mesh>
      <lineSegments geometry={borders}><lineBasicMaterial color="#3f6fb5" transparent opacity={0.45 * glow} /></lineSegments>
      <lineSegments geometry={outline}><lineBasicMaterial color="#9cc4ff" transparent opacity={0.95 * glow} /></lineSegments>
    </group>
  );
};

/** Arco luminoso entre dos puntos del mapa, dibujado progresivamente. */
export const MapArc: React.FC<{ from: [number, number]; to: [number, number]; k: number; height?: number; color?: string }> = ({ from, to, k, height = 2.2, color = "#FFD60A" }) => {
  const curve = useMemo(() => new THREE.QuadraticBezierCurve3(new THREE.Vector3(from[0], from[1], 0.45), new THREE.Vector3((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, height), new THREE.Vector3(to[0], to[1], 0.45)), [from, to, height]);
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 120, 0.05, 10), [curve]);
  const total = 120 * 10 * 6;
  geo.setDrawRange(0, Math.floor(total * Math.min(1, Math.max(0, k))));
  const head = curve.getPoint(Math.min(1, Math.max(0, k)));
  return (
    <group>
      <mesh geometry={geo}><meshBasicMaterial color={color} toneMapped={false} /></mesh>
      {k > 0 && k < 1 && (<mesh position={head}><sphereGeometry args={[0.14, 16, 12]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>)}
    </group>
  );
};
