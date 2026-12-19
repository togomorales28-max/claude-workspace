// Modelos 3D originales, construidos con geometría procedural (sin modelos ni logos de terceros).
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/* ---------- utilidades ---------- */
export const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const Entorno: React.FC = () => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = tex;
    return () => {
      tex.dispose();
      pm.dispose();
    };
  }, [gl, scene]);
  return null;
};

const lienzo = (w: number, h: number, pintar: (c: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  pintar(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/* ---------- estadio ---------- */
export const Campo: React.FC<{ tinte?: string }> = ({ tinte = "#0d3a1c" }) => {
  const tex = useMemo(
    () =>
      lienzo(1024, 2048, (c) => {
        for (let i = 0; i < 24; i++) {
          c.fillStyle = i % 2 ? tinte : new THREE.Color(tinte).multiplyScalar(1.25).getStyle();
          c.fillRect(0, (i * 2048) / 24, 1024, 2048 / 24 + 1);
        }
        c.strokeStyle = "rgba(255,255,255,0.85)";
        c.lineWidth = 8;
        for (let y = 0; y <= 20; y++) {
          const yy = 124 + y * 90;
          c.beginPath();
          c.moveTo(60, yy);
          c.lineTo(964, yy);
          c.stroke();
          for (let k = 1; k < 5; k++) {
            c.fillStyle = "rgba(255,255,255,0.7)";
            c.fillRect(330, yy + k * 18 - 2, 30, 4);
            c.fillRect(664, yy + k * 18 - 2, 30, 4);
          }
        }
        c.strokeRect(60, 124, 904, 1800);
        c.font = "bold 64px Arial";
        c.fillStyle = "rgba(255,255,255,0.8)";
        c.textAlign = "center";
        const nums = [10, 20, 30, 40, 50, 40, 30, 20, 10];
        nums.forEach((n, i) => {
          const yy = 124 + (i + 1) * 180;
          c.save();
          c.translate(150, yy);
          c.rotate(Math.PI / 2);
          c.fillText(String(n), 0, 20);
          c.restore();
          c.save();
          c.translate(874, yy);
          c.rotate(-Math.PI / 2);
          c.fillText(String(n), 0, 20);
          c.restore();
        });
      }),
    [tinte],
  );
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[30, 60]} />
      <meshStandardMaterial map={tex} roughness={0.95} metalness={0} />
    </mesh>
  );
};

export const Tribunas: React.FC<{ t: number; color?: string }> = ({ t, color = "#2a3550" }) => {
  // público como miles de puntos (flashes de cámaras que titilan)
  const { geo, base } = useMemo(() => {
    const n = 9000;
    const pos = new Float32Array(n * 3);
    const base = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = rnd(i) * Math.PI * 2;
      const fila = rnd(i + 99);
      const r = 24 + fila * 16;
      pos[i * 3] = Math.cos(a) * r * 0.75;
      pos[i * 3 + 1] = 1 + fila * 14;
      pos[i * 3 + 2] = Math.sin(a) * r * 1.35;
      base[i] = rnd(i + 7);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return { geo: g, base };
  }, []);
  const col = geo.getAttribute("color") as THREE.BufferAttribute;
  const c = new THREE.Color(color);
  for (let i = 0; i < base.length; i++) {
    const flash = rnd(i + Math.floor(t * 8) * 13.3) > 0.996 ? 3 : 1;
    const k = (0.35 + base[i] * 0.5) * flash;
    col.setXYZ(i, Math.min(1, c.r * k + (flash > 1 ? 0.8 : 0)), Math.min(1, c.g * k + (flash > 1 ? 0.8 : 0)), Math.min(1, c.b * k + (flash > 1 ? 0.8 : 0)));
  }
  col.needsUpdate = true;
  return (
    <points geometry={geo}>
      <pointsMaterial size={0.28} vertexColors sizeAttenuation transparent opacity={0.9} depthWrite={false} />
    </points>
  );
};

/** Torre de luces con haz volumétrico (cono aditivo). */
export const Reflector: React.FC<{ pos: [number, number, number]; color?: string; intensidad?: number; mira?: [number, number, number] }> = ({
  pos,
  color = "#cfe3ff",
  intensidad = 1,
  mira = [0, 0, 0],
}) => {
  const q = useMemo(() => {
    const dir = new THREE.Vector3(...mira).sub(new THREE.Vector3(...pos));
    const len = dir.length();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
    return { quat, len, mid: new THREE.Vector3(...pos).add(dir.multiplyScalar(0.5)) };
  }, [pos, mira]);
  return (
    <group>
      <mesh position={pos}>
        <boxGeometry args={[2.2, 1.2, 0.3]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      {intensidad > 0 && <mesh position={q.mid} quaternion={q.quat}>
        <coneGeometry args={[q.len * 0.32, q.len, 32, 1, true]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.045 * intensidad}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>}
    </group>
  );
};

export const Polvo: React.FC<{ t: number; n?: number; color?: string; area?: number }> = ({ t, n = 600, color = "#ffe9b0", area = 14 }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return g;
  }, [n]);
  const p = geo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    const y = (rnd(i * 3) * 10 + t * (0.15 + rnd(i) * 0.3)) % 10;
    p.setXYZ(
      i,
      (rnd(i * 3 + 1) - 0.5) * area + Math.sin(t * 0.5 + i) * 0.3,
      y,
      (rnd(i * 3 + 2) - 0.5) * area + Math.cos(t * 0.4 + i) * 0.3,
    );
  }
  p.needsUpdate = true;
  return (
    <points geometry={geo}>
      <pointsMaterial size={0.05} color={color} transparent opacity={0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
    </points>
  );
};

/** Estallido de chispas que parte de `origen` en el segundo `t0`. */
export const Chispas: React.FC<{ t: number; t0: number; origen?: [number, number, number]; color?: string; n?: number }> = ({
  t,
  t0,
  origen = [0, 0, 0],
  color = "#ffd27a",
  n = 260,
}) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return g;
  }, [n]);
  const dt = t - t0;
  if (dt < 0 || dt > 2.2) return null;
  const p = geo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    const th = rnd(i) * Math.PI * 2;
    const ph = Math.acos(2 * rnd(i + 50) - 1);
    const v = 3 + rnd(i + 9) * 9;
    const d = v * (1 - Math.exp(-dt * 2.5)) / 2.5;
    p.setXYZ(
      i,
      origen[0] + Math.sin(ph) * Math.cos(th) * d,
      origen[1] + Math.cos(ph) * d - 2.5 * dt * dt,
      origen[2] + Math.sin(ph) * Math.sin(th) * d,
    );
  }
  p.needsUpdate = true;
  return (
    <points geometry={geo}>
      <pointsMaterial size={0.09} color={color} transparent opacity={Math.max(0, 1 - dt / 2.2)} blending={THREE.AdditiveBlending} depthWrite={false} />
    </points>
  );
};

/* ---------- trofeo ---------- */
export const Trofeo: React.FC<{ brillo?: number }> = ({ brillo = 1 }) => {
  const perfil = useMemo(() => {
    const p: [number, number][] = [
      [0, 0], [1.25, 0], [1.25, 0.35], [1.05, 0.4], [1.05, 0.75], [0.8, 0.8], [0.62, 1.0], [0.3, 1.25],
      [0.2, 1.6], [0.16, 2.4], [0.22, 2.9], [0.32, 3.15], [0.12, 3.3], [0, 3.3],
    ];
    return new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 72);
  }, []);
  const oro = (
    <meshStandardMaterial color="#e8b84a" metalness={1} roughness={0.18} envMapIntensity={1.6 * brillo} emissive="#3a2400" emissiveIntensity={0.3 * brillo} />
  );
  return (
    <group>
      <mesh geometry={perfil}>{oro}</mesh>
      {/* base de madera oscura */}
      <mesh position={[0, -0.35, 0]}>
        <cylinderGeometry args={[1.45, 1.55, 0.7, 72]} />
        <meshStandardMaterial color="#141018" metalness={0.3} roughness={0.35} />
      </mesh>
      {/* balón */}
      <group position={[0, 3.85, 0]} rotation={[0.35, 0.4, -0.55]}>
        <mesh scale={[0.55, 0.55, 0.92]}>
          <sphereGeometry args={[1, 64, 48]} />
          {oro}
        </mesh>
        {[-0.24, -0.12, 0, 0.12, 0.24].map((z, i) => (
          <mesh key={i} position={[0, 0.55, z]}>
            <boxGeometry args={[0.16, 0.03, 0.035]} />
            <meshStandardMaterial color="#fff2c2" metalness={1} roughness={0.25} />
          </mesh>
        ))}
        <mesh position={[0, 0.555, 0]}>
          <boxGeometry args={[0.035, 0.03, 0.6]} />
          <meshStandardMaterial color="#fff2c2" metalness={1} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
};

/* ---------- casco ---------- */
const barra = (pts: [number, number, number][], r = 0.045) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 48, r, 10, false);

export const Casco: React.FC<{ c1: string; c2: string; mascara: string; brillo?: number }> = ({ c1, c2, mascara, brillo = 1 }) => {
  const g = useMemo(() => {
    const arco = (y: number, rx: number, z0: number, ab = 1.05) => {
      const pts: [number, number, number][] = [];
      for (let i = 0; i <= 12; i++) {
        const a = -ab + (i / 12) * ab * 2;
        pts.push([Math.sin(a) * rx, y, z0 + Math.cos(a) * 0.42 - 0.42]);
      }
      return barra(pts);
    };
    return {
      // cúpula hasta la frente; por detrás y a los lados baja más (cara abierta al frente, +z)
      concha: new THREE.SphereGeometry(1, 64, 48, 0, Math.PI * 2, 0, Math.PI * 0.47),
      quijada: new THREE.SphereGeometry(1, 64, 24, Math.PI * 0.5 + Math.PI * 0.3, Math.PI * 1.4, Math.PI * 0.47, Math.PI * 0.26),
      franja: new THREE.TorusGeometry(1.012, 0.09, 12, 64, Math.PI * 0.95),
      barras: [arco(-0.18, 0.72, 1.17), arco(-0.42, 0.62, 1.12), arco(-0.64, 0.45, 1.02, 0.9)],
      vert: [
        barra([[0, 0.05, 1.08], [0, -0.3, 1.18], [0, -0.66, 1.03]]),
        barra([[0.3, -0.05, 1.04], [0.3, -0.4, 1.1], [0.25, -0.66, 0.98]]),
        barra([[-0.3, -0.05, 1.04], [-0.3, -0.4, 1.1], [-0.25, -0.66, 0.98]]),
        barra([[0.68, 0.0, 0.72], [0.72, -0.2, 0.92]]),
        barra([[-0.68, 0.0, 0.72], [-0.72, -0.2, 0.92]]),
      ],
    };
  }, []);
  const pintura = <meshPhysicalMaterial color={c1} metalness={0.35} roughness={0.22} clearcoat={1} clearcoatRoughness={0.06} envMapIntensity={1.3 * brillo} />;
  const metal = <meshStandardMaterial color={mascara} metalness={0.6} roughness={0.35} />;
  return (
    <group>
      <mesh geometry={g.concha} scale={[0.95, 1.02, 1.12]}>
        {pintura}
      </mesh>
      <mesh geometry={g.quijada} scale={[0.95, 1.02, 1.12]}>
        {pintura}
      </mesh>
      {/* visera de la frente */}
      <mesh position={[0, 0.0, 0]} scale={[0.96, 1.0, 1.12]} rotation={[Math.PI / 2, 0, Math.PI * 0.25]}>
        <torusGeometry args={[0.995, 0.05, 10, 48, Math.PI * 0.5]} />
        {pintura}
      </mesh>
      {/* franja central de proa a popa */}
      <mesh geometry={g.franja} scale={[0.95, 1.02, 1.12]} rotation={[0, Math.PI / 2, Math.PI * 0.03]}>
        <meshPhysicalMaterial color={c2} metalness={0.4} roughness={0.25} clearcoat={1} />
      </mesh>
      {/* orificios de oreja */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[0.93 * s, -0.2, 0.05]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.11, 0.11, 0.05, 24]} />
          <meshStandardMaterial color="#050505" />
        </mesh>
      ))}
      {g.barras.map((b, i) => (
        <mesh key={i} geometry={b}>
          {metal}
        </mesh>
      ))}
      {g.vert.map((b, i) => (
        <mesh key={"v" + i} geometry={b}>
          {metal}
        </mesh>
      ))}
      {/* interior oscuro */}
      <mesh scale={[0.9, 0.95, 1.05]}>
        <sphereGeometry args={[1, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.75]} />
        <meshStandardMaterial color="#020203" side={THREE.BackSide} />
      </mesh>
    </group>
  );
};

/* ---------- felino (jaguar / león) ---------- */
const pielJaguar = () =>
  lienzo(512, 512, (c) => {
    c.fillStyle = "#c9902e";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 90; i++) {
      const x = rnd(i) * 512;
      const y = rnd(i + 300) * 512;
      const r = 10 + rnd(i + 600) * 14;
      c.fillStyle = "#16100a";
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + rnd(i + k) * 0.6;
        c.beginPath();
        c.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, 5 + rnd(i * k) * 4, 4, a, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = "#a8701c";
      c.beginPath();
      c.arc(x, y, r * 0.55, 0, Math.PI * 2);
      c.fill();
    }
  });

export const Felino: React.FC<{ tipo: "jaguar" | "leon"; t: number; paso?: number; rugir?: number; ojos?: string }> = ({
  tipo,
  t,
  paso = 0,
  rugir = 0,
  ojos = "#ffd23a",
}) => {
  const tex = useMemo(() => (tipo === "jaguar" ? pielJaguar() : null), [tipo]);
  const colorPiel = tipo === "jaguar" ? "#ffffff" : "#c79a55";
  const piel = <meshStandardMaterial map={tex ?? undefined} color={colorPiel} roughness={0.75} flatShading />;
  const ciclo = t * 6 * paso;
  const sube = Math.abs(Math.sin(ciclo)) * 0.08 * paso;
  const pata = (x: number, z: number, fase: number) => {
    const a = Math.sin(ciclo + fase) * 0.65 * paso;
    const b = Math.max(0, -Math.sin(ciclo + fase + 0.8)) * 0.9 * paso;
    return (
      <group position={[x, 0.95, z]} rotation={[a, 0, 0]}>
        <mesh position={[0, -0.25, 0]}>
          <cylinderGeometry args={[0.14, 0.11, 0.55, 8]} />
          {piel}
        </mesh>
        <group position={[0, -0.5, 0]} rotation={[-b, 0, 0]}>
          <mesh position={[0, -0.22, 0]}>
            <cylinderGeometry args={[0.1, 0.09, 0.45, 8]} />
            {piel}
          </mesh>
          <mesh position={[0, -0.45, 0.06]}>
            <sphereGeometry args={[0.12, 8, 6]} />
            {piel}
          </mesh>
        </group>
      </group>
    );
  };
  const cola = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 10; i++) pts.push(new THREE.Vector3(0, 1.15 + i * 0.04 - (i * i) * 0.008, -1.05 - i * 0.12));
    return pts;
  }, []);
  const colaAnim = cola.map((p, i) => new THREE.Vector3(Math.sin(t * 3 + i * 0.4) * 0.03 * i, p.y + Math.sin(t * 2 + i * 0.3) * 0.02 * i, p.z));
  const colaGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(colaAnim), 20, 0.06, 6, false);
  const abre = rugir * 0.5;
  return (
    <group position={[0, sube, 0]}>
      {/* cuerpo */}
      <mesh position={[0, 1.15, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.9]}>
        <capsuleGeometry args={[0.42, 1.5, 6, 12]} />
        {piel}
      </mesh>
      <mesh position={[0, 1.25, 0.75]} scale={[1, 1.05, 1]}>
        <sphereGeometry args={[0.5, 12, 10]} />
        {piel}
      </mesh>
      {/* cabeza */}
      <group position={[0, 1.65, 1.25]} rotation={[-0.15 - rugir * 0.35, 0, 0]}>
        <mesh scale={[0.85, 0.75, 0.95]}>
          <sphereGeometry args={[0.42, 12, 10]} />
          {piel}
        </mesh>
        <mesh position={[0, -0.06, 0.36]} scale={[0.75, 0.55, 0.8]}>
          <sphereGeometry args={[0.28, 10, 8]} />
          {piel}
        </mesh>
        {/* mandíbula */}
        <mesh position={[0, -0.2 - abre * 0.3, 0.3]} rotation={[abre, 0, 0]} scale={[0.6, 0.3, 0.75]}>
          <sphereGeometry args={[0.28, 10, 8]} />
          {piel}
        </mesh>
        {rugir > 0.05 && (
          <mesh position={[0, -0.14, 0.42]} scale={[0.45, 0.25 * rugir + 0.02, 0.3]}>
            <sphereGeometry args={[0.28, 10, 8]} />
            <meshStandardMaterial color="#3a0505" />
          </mesh>
        )}
        <mesh position={[0, 0.0, 0.6]}>
          <sphereGeometry args={[0.07, 8, 6]} />
          <meshStandardMaterial color="#1a0d08" roughness={0.4} />
        </mesh>
        {[1, -1].map((s) => (
          <group key={s}>
            <mesh position={[0.2 * s, 0.1, 0.33]}>
              <sphereGeometry args={[0.06, 10, 8]} />
              <meshBasicMaterial color={ojos} toneMapped={false} />
            </mesh>
            <mesh position={[0.26 * s, 0.32, -0.02]} rotation={[0, 0, -0.3 * s]}>
              <coneGeometry args={[0.1, 0.18, 6]} />
              {piel}
            </mesh>
          </group>
        ))}
        {tipo === "leon" &&
          Array.from({ length: 34 }).map((_, i) => {
            const a = (i / 34) * Math.PI * 2;
            const r = 0.42 + (i % 2) * 0.08;
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * r, Math.sin(a) * r * 0.95 - 0.05, -0.12]}
                rotation={[0, 0, a - Math.PI / 2]}
              >
                <coneGeometry args={[0.13, 0.55 + (i % 3) * 0.12, 5]} />
                <meshStandardMaterial color={i % 2 ? "#5b3212" : "#7a4718"} roughness={0.9} flatShading />
              </mesh>
            );
          })}
      </group>
      {tipo === "leon" && (
        <mesh position={[0, 1.4, 0.95]} scale={[1, 1.1, 0.9]}>
          <sphereGeometry args={[0.6, 10, 8]} />
          <meshStandardMaterial color="#6a3b15" roughness={0.9} flatShading />
        </mesh>
      )}
      {pata(0.24, 0.75, 0)}
      {pata(-0.24, 0.75, Math.PI)}
      {pata(0.24, -0.75, Math.PI * 0.5)}
      {pata(-0.24, -0.75, Math.PI * 1.5)}
      <mesh geometry={colaGeo}>{piel}</mesh>
      {tipo === "leon" && (
        <mesh position={colaAnim[10].toArray()}>
          <sphereGeometry args={[0.12, 8, 6]} />
          <meshStandardMaterial color="#5b3212" flatShading />
        </mesh>
      )}
    </group>
  );
};

/* ---------- guerrero vikingo (diseño original) ---------- */
export const Vikingo: React.FC<{ t: number; ataque?: number }> = ({ t, ataque = 0 }) => {
  const resp = Math.sin(t * 2.2) * 0.03;
  const tela = (c: string) => <meshStandardMaterial color={c} roughness={0.85} flatShading />;
  const metal = <meshStandardMaterial color="#c7ccd6" metalness={1} roughness={0.25} />;
  const oro = <meshStandardMaterial color="#FFC62F" metalness={1} roughness={0.3} />;
  const cuerno = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const k = i / 10;
      pts.push(new THREE.Vector3(0.35 + k * 0.45, 0.15 + Math.sin(k * 1.9) * 0.55, -k * 0.1));
    }
    const curva = new THREE.CatmullRomCurve3(pts);
    const g = new THREE.TubeGeometry(curva, 24, 0.09, 10, false);
    // afinar el tubo hacia la punta
    const p = g.getAttribute("position") as THREE.BufferAttribute;
    const center = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const seg = Math.floor(i / 11);
      const k = seg / 24;
      curva.getPointAt(Math.min(1, k), center);
      const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).sub(center).multiplyScalar(1 - k * 0.92).add(center);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  }, []);
  const brazoD = -0.4 - ataque * 1.9 + Math.sin(t * 1.5) * 0.05;
  return (
    <group position={[0, resp, 0]}>
      {/* piernas */}
      {[1, -1].map((s) => (
        <group key={s}>
          <mesh position={[0.25 * s, 0.6, 0]}>
            <cylinderGeometry args={[0.17, 0.14, 1.2, 8]} />
            {tela("#2b2233")}
          </mesh>
          <mesh position={[0.25 * s, 0.1, 0.05]}>
            <boxGeometry args={[0.3, 0.22, 0.45]} />
            {tela("#3b2414")}
          </mesh>
        </group>
      ))}
      {/* torso y cinturón */}
      <mesh position={[0, 1.65, 0]} scale={[1, 1, 0.75]}>
        <cylinderGeometry args={[0.62, 0.45, 1.15, 10]} />
        {tela("#4F2683")}
      </mesh>
      <mesh position={[0, 1.12, 0]}>
        <cylinderGeometry args={[0.48, 0.48, 0.14, 12]} />
        {tela("#3b2414")}
      </mesh>
      <mesh position={[0, 1.12, 0.38]}>
        <boxGeometry args={[0.18, 0.16, 0.06]} />
        {oro}
      </mesh>
      {/* capa de piel en hombros */}
      <mesh position={[0, 2.2, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.8, 1]}>
        <torusGeometry args={[0.52, 0.2, 8, 16]} />
        {tela("#6f5a45")}
      </mesh>
      {/* cabeza, barba y casco con cuernos */}
      <group position={[0, 2.7, 0]}>
        <mesh>
          <sphereGeometry args={[0.32, 14, 12]} />
          <meshStandardMaterial color="#d7a37f" roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.32, 0.17]} rotation={[Math.PI - 0.25, 0, 0]}>
          <coneGeometry args={[0.27, 0.65, 8]} />
          {tela("#c0661f")}
        </mesh>
        {[1, -1].map((s) => (
          <mesh key={s} position={[0.11 * s, 0.05, 0.28]}>
            <sphereGeometry args={[0.04, 8, 6]} />
            <meshBasicMaterial color="#9ad8ff" toneMapped={false} />
          </mesh>
        ))}
        <mesh position={[0, 0.06, 0]}>
          <sphereGeometry args={[0.35, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          {metal}
        </mesh>
        <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.35, 0.04, 8, 24]} />
          {oro}
        </mesh>
        <mesh position={[0, -0.08, 0.36]}>
          <boxGeometry args={[0.07, 0.32, 0.05]} />
          {metal}
        </mesh>
        <mesh geometry={cuerno}>
          <meshStandardMaterial color="#efe4cf" roughness={0.5} />
        </mesh>
        <mesh geometry={cuerno} scale={[-1, 1, 1]}>
          <meshStandardMaterial color="#efe4cf" roughness={0.5} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* brazo izquierdo con escudo */}
      <group position={[-0.72, 2.1, 0]} rotation={[-0.6, 0, 0.25]}>
        <mesh position={[0, -0.45, 0]}>
          <cylinderGeometry args={[0.14, 0.12, 0.9, 8]} />
          {tela("#d7a37f")}
        </mesh>
        <group position={[-0.12, -0.75, 0.35]} rotation={[Math.PI / 2 - 0.3, 0, 0.1]}>
          <mesh>
            <cylinderGeometry args={[0.62, 0.62, 0.08, 32]} />
            <meshStandardMaterial color="#4F2683" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.05, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.08, 20]} />
            {oro}
          </mesh>
          <mesh position={[0, 0.045, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.6, 0.04, 8, 40]} />
            {oro}
          </mesh>
          {[0, 1, 2, 3].map((k) => (
            <mesh key={k} position={[0, 0.045, 0]} rotation={[0, (k * Math.PI) / 4, 0]}>
              <boxGeometry args={[1.15, 0.02, 0.07]} />
              {oro}
            </mesh>
          ))}
        </group>
      </group>
      {/* brazo derecho con hacha */}
      <group position={[0.72, 2.1, 0]} rotation={[brazoD, 0, -0.2]}>
        <mesh position={[0, -0.45, 0]}>
          <cylinderGeometry args={[0.14, 0.12, 0.9, 8]} />
          {tela("#d7a37f")}
        </mesh>
        <group position={[0, -0.9, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh position={[0, 0.4, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 1.4, 8]} />
            {tela("#4a2c14")}
          </mesh>
          <mesh position={[0.16, 0.98, 0]} scale={[1, 1, 0.25]}>
            <cylinderGeometry args={[0.28, 0.08, 0.4, 3]} />
            {metal}
          </mesh>
        </group>
      </group>
    </group>
  );
};

/* ---------- corona, boleto y candado ---------- */
export const Corona: React.FC = () => {
  const oro = <meshStandardMaterial color="#f2c14e" metalness={1} roughness={0.15} envMapIntensity={1.8} emissive="#3a2600" emissiveIntensity={0.35} />;
  return (
    <group>
      <mesh>
        <cylinderGeometry args={[1, 1, 0.55, 64, 1, true]} />
        <meshStandardMaterial color="#f2c14e" metalness={1} roughness={0.15} side={THREE.DoubleSide} envMapIntensity={1.8} />
      </mesh>
      <mesh position={[0, -0.27, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.0, 0.07, 10, 64]} />
        {oro}
      </mesh>
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a), 0.6, Math.sin(a)]}>
            <mesh>
              <coneGeometry args={[0.24, 0.8, 4]} />
              {oro}
            </mesh>
            <mesh position={[0, 0.45, 0]}>
              <sphereGeometry args={[0.1, 16, 12]} />
              {oro}
            </mesh>
            <mesh position={[0, -0.4, 0.02]} scale={[1, 1, 0.6]}>
              <octahedronGeometry args={[0.13]} />
              <meshPhysicalMaterial color={i % 2 ? "#00c2d1" : "#ff2d55"} metalness={0} roughness={0} transmission={0.4} emissive={i % 2 ? "#00626a" : "#7a0019"} emissiveIntensity={1.2} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

export const Boleto: React.FC<{ progreso: number }> = ({ progreso }) => {
  const tex = useMemo(
    () =>
      lienzo(1200, 560, (c) => {
        const g = c.createLinearGradient(0, 0, 1200, 560);
        g.addColorStop(0, "#FB4F14");
        g.addColorStop(1, "#7a1f00");
        c.fillStyle = g;
        c.fillRect(0, 0, 1200, 560);
        c.strokeStyle = "rgba(255,255,255,0.35)";
        c.setLineDash([14, 12]);
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(880, 20);
        c.lineTo(880, 540);
        c.stroke();
        c.setLineDash([]);
        c.strokeStyle = "rgba(255,255,255,0.8)";
        c.lineWidth = 6;
        c.strokeRect(24, 24, 1152, 512);
        c.fillStyle = "#fff";
        c.font = "900 54px Arial";
        c.fillText("BOLETO", 70, 120);
        c.font = "900 120px Arial";
        c.fillText("PLAYOFFS", 64, 250);
        c.font = "700 44px Arial";
        c.fillStyle = "#ffe0d1";
        c.fillText("DENVER · TEMPORADA 2026", 70, 330);
        c.font = "700 36px Arial";
        c.fillText("PASE ESPECIAL · ENERO", 70, 470);
        c.save();
        c.translate(1040, 280);
        c.rotate(-Math.PI / 2);
        c.font = "900 64px Arial";
        c.fillStyle = "#fff";
        c.textAlign = "center";
        c.fillText("ADMIT 1", 0, 20);
        c.restore();
      }),
    [],
  );
  return (
    <group>
      <mesh>
        <boxGeometry args={[4, 1.87, 0.04]} />
        <meshStandardMaterial attach="material-0" color="#b33600" />
        <meshStandardMaterial attach="material-1" color="#b33600" />
        <meshStandardMaterial attach="material-2" color="#b33600" />
        <meshStandardMaterial attach="material-3" color="#b33600" />
        <meshStandardMaterial attach="material-4" map={tex} roughness={0.4} metalness={0.2} />
        <meshStandardMaterial attach="material-5" color="#401300" />
      </mesh>
      {/* velo oscuro que se retira: parte "bloqueada" */}
      <mesh position={[2 - (4 * (1 - progreso)) / 2, 0, 0.03]}>
        <planeGeometry args={[4 * (1 - progreso), 1.87]} />
        <meshBasicMaterial color="#05070d" transparent opacity={0.78} />
      </mesh>
      {/* candado */}
      <group position={[2 - 4 * (1 - progreso), 0, 0.25]} scale={0.55}>
        <mesh>
          <boxGeometry args={[1, 0.8, 0.35]} />
          <meshStandardMaterial color="#cfd5df" metalness={1} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.4 + progreso * 0.35, 0]}>
          <torusGeometry args={[0.32, 0.08, 12, 32, Math.PI]} />
          <meshStandardMaterial color="#cfd5df" metalness={1} roughness={0.2} />
        </mesh>
        <mesh position={[-0.32, 0.4 + progreso * 0.35 - 0.12, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.24, 12]} />
          <meshStandardMaterial color="#cfd5df" metalness={1} roughness={0.2} />
        </mesh>
        <mesh position={[0, -0.05, 0.18]}>
          <cylinderGeometry args={[0.08, 0.08, 0.02, 16]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      </group>
    </group>
  );
};
