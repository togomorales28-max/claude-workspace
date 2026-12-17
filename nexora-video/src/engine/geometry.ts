import { rnd, rotY, Vec3 } from "./math";

// Precomputed, deterministic scene data shared by every frame.

export const PARTICLE_COUNT = 2600;
export const SPHERE_RADIUS = 470;

export type ColorKey = 0 | 1 | 2; // ice, cyan, amber

export type Particle = {
  scatter: Vec3; // where it is born (0 s)
  sphere: Vec3; // its slot on the digital sphere
  gatherDelay: number; // s
  gatherDur: number; // s
  swirl: number; // rad of inward spiral while gathering
  morphDelay: number; // s, staggered unfurl into the network
  edge: number; // edge it rides once the network is formed (-1 = node)
  node: number; // node index if it is a node
  u: number; // position along edge
  flow: number; // speed along edge (edge lengths / s)
  jitter: Vec3;
  size: number;
  color: ColorKey;
  pulse: boolean; // fast amber data packet
  collapseDelay: number;
  burstDir: Vec3;
  burstDist: number;
  twinkle: number;
};

export type Net = {
  nodes: { base: Vec3; shell: number; size: number }[];
  edges: [number, number][];
};

// ------------------------------------------------------------------ network
const SHELLS = [
  { r: 360, count: 34 },
  { r: 700, count: 62 },
  { r: 1080, count: 96 },
];
export const SHELL_SPIN = [0.32, -0.2, 0.12]; // rad/s, counter-rotating shells
export const NET_Y_STRETCH = 1.42; // use the vertical frame

const fib = (i: number, n: number, r: number, seed: number): Vec3 => {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const y = 1 - ((i + 0.5) / n) * 2;
  const rad = Math.sqrt(1 - y * y);
  const th = golden * i + seed;
  return [Math.cos(th) * rad * r, y * r, Math.sin(th) * rad * r];
};

const buildNet = (): Net => {
  const nodes: Net["nodes"] = [];
  SHELLS.forEach((s, si) => {
    for (let i = 0; i < s.count; i++) {
      const p = fib(i, s.count, s.r, si * 1.7);
      const j = 0.16 * s.r;
      nodes.push({
        base: [
          p[0] + (rnd(`nx${si}-${i}`) - 0.5) * j,
          (p[1] + (rnd(`ny${si}-${i}`) - 0.5) * j) * NET_Y_STRETCH,
          p[2] + (rnd(`nz${si}-${i}`) - 0.5) * j,
        ],
        shell: si,
        size: 1 + rnd(`ns${si}-${i}`) * 1.4 + (si === 0 ? 0.6 : 0),
      });
    }
  });
  const edges: [number, number][] = [];
  const seen = new Set<string>();
  const add = (a: number, b: number) => {
    const k = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (a === b || seen.has(k)) return;
    seen.add(k);
    edges.push([a, b]);
  };
  const d2 = (a: Vec3, b: Vec3) =>
    (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  nodes.forEach((n, i) => {
    const same = nodes
      .map((m, j) => ({ j, d: d2(n.base, m.base), s: m.shell }))
      .filter((x) => x.j !== i && x.s === n.shell)
      .sort((a, b) => a.d - b.d);
    for (let k = 0; k < 3; k++) add(i, same[k].j);
    // one spoke outward to the next shell
    if (n.shell < SHELLS.length - 1) {
      const out = nodes
        .map((m, j) => ({ j, d: d2(n.base, m.base), s: m.shell }))
        .filter((x) => x.s === n.shell + 1)
        .sort((a, b) => a.d - b.d);
      add(i, out[0].j);
      if (rnd(`sp${i}`) > 0.6) add(i, out[1].j);
    }
  });
  return { nodes, edges };
};

export const NET = buildNet();

// ------------------------------------------------------------------ particles
const buildParticles = (): Particle[] => {
  const ps: Particle[] = [];
  const M = NET.nodes.length;
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const r = (k: string) => rnd(`${k}-${i}`);
    // birth: a wide, deep cloud, denser toward the centre
    const th = r("a") * Math.PI * 2;
    const ph = Math.acos(2 * r("b") - 1);
    const rad = 900 + Math.pow(r("c"), 0.6) * 2400;
    const scatter: Vec3 = [
      Math.sin(ph) * Math.cos(th) * rad,
      Math.cos(ph) * rad * 1.5,
      Math.sin(ph) * Math.sin(th) * rad,
    ];
    // sphere: 88 % on the shell, 12 % a faint inner core
    const onShell = r("shell") < 0.88;
    const sp = fib(i, PARTICLE_COUNT, SPHERE_RADIUS, 0);
    const sphere: Vec3 = onShell
      ? sp
      : (sp.map((v) => v * (0.25 + 0.6 * r("core"))) as Vec3);
    const isNode = i < M;
    const edge = isNode ? -1 : Math.floor(r("e") * NET.edges.length);
    const pulse = !isNode && r("pulse") < 0.045;
    const colorRoll = r("col");
    const color: ColorKey = pulse ? 2 : colorRoll < 0.58 ? 0 : colorRoll < 0.985 ? 1 : 2;
    // latitude drives the unfurl so the network "peels" off the sphere
    const lat = sphere[1] / SPHERE_RADIUS; // -1..1
    const dir = sp.map((v) => v / SPHERE_RADIUS) as Vec3;
    ps.push({
      scatter,
      sphere,
      gatherDelay: 0.15 + Math.pow(r("gd"), 0.8) * 2.4,
      gatherDur: 1.7 + r("gdu") * 0.9,
      swirl: 1.4 + r("sw") * 1.6,
      morphDelay: (1 - lat) * 0.5 * 1.15 + r("md") * 0.35,
      edge,
      node: isNode ? i : -1,
      u: r("u"),
      flow: pulse ? 0.55 + r("fl") * 0.4 : 0.05 + r("fl") * 0.09,
      jitter: [(r("j1") - 0.5) * 5, (r("j2") - 0.5) * 5, (r("j3") - 0.5) * 5],
      size: isNode ? 1.9 + r("s") * 1.6 : pulse ? 1.9 : 0.8 + Math.pow(r("s"), 3) * 1.3,
      color,
      pulse,
      collapseDelay: r("cd") * 0.32,
      burstDir: rotY(dir, r("bd") * 0.6),
      burstDist: 500 + Math.pow(r("bdist"), 0.7) * 2600,
      twinkle: r("tw") * 10,
    });
  }
  return ps;
};

export const PARTICLES = buildParticles();
