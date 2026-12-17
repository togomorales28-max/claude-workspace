import { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { cameraAt, coc, project, Cam } from "../engine/camera";
import {
  NET,
  Particle,
  PARTICLES,
  SHELL_SPIN,
  SPHERE_RADIUS,
} from "../engine/geometry";
import {
  clamp01,
  easeInOutCubic,
  easeInQuart,
  easeOutCubic,
  easeOutExpo,
  mix3,
  prog,
  rnd,
  rotY,
  smooth,
  Vec3,
} from "../engine/math";
import { getSprites } from "../engine/sprites";
import { T } from "../timeline";

const W = 1080;
const H = 1920;

// ------------------------------------------------------------- positions
const SPHERE_SPIN = 0.32;

const nodePos = (i: number, t: number): Vec3 => {
  const n = NET.nodes[i];
  return rotY(n.base, SHELL_SPIN[n.shell] * Math.max(0, t - T.morphStart));
};

const netPos = (p: Particle, t: number): Vec3 => {
  if (p.node >= 0) return nodePos(p.node, t);
  const [a, b] = NET.edges[p.edge];
  const u = (p.u + p.flow * Math.max(0, t - T.morphStart)) % 1;
  const q = mix3(nodePos(a, t), nodePos(b, t), u);
  return [q[0] + p.jitter[0], q[1] + p.jitter[1], q[2] + p.jitter[2]];
};

const spherePos = (p: Particle, t: number): Vec3 => rotY(p.sphere, SPHERE_SPIN * t);

type State = { pos: Vec3; alpha: number; size: number; heat: number };

const particleState = (p: Particle, t: number): State => {
  // 1) gather: drifting dust spirals into the sphere
  const g = easeOutExpo(prog(t, p.gatherDelay, p.gatherDelay + p.gatherDur) ** 0.85);
  const drift: Vec3 = [
    p.scatter[0] + Math.sin(t * 0.4 + p.twinkle) * 60,
    p.scatter[1] - t * 40,
    p.scatter[2],
  ];
  let pos = rotY(mix3(drift, spherePos(p, t), g), p.swirl * (1 - g));
  let alpha = 0.55 + 0.45 * g;
  alpha *= smooth(prog(t, p.gatherDelay - 0.6, p.gatherDelay + 0.2));
  let size = p.node >= 0 ? 1.2 + 0.4 * g : p.size * (0.8 + 0.2 * g);
  let heat = 0;

  // sphere scan band sweeping pole to pole just before the transformation
  if (t > 2.8 && t < T.morphStart + 0.6) {
    const bandY = SPHERE_RADIUS * (1 - 2 * easeInOutCubic(prog(t, 3.0, 4.9)));
    const d = Math.abs(p.sphere[1] - bandY);
    heat += Math.exp(-(d * d) / (2 * 22 * 22)) * g * (1 - prog(t, 4.9, 5.4));
  }

  // 2) morph: the sphere peels open into a 3D network
  if (t >= T.morphStart) {
    const m = easeInOutCubic(prog(t, T.morphStart + p.morphDelay, T.morphStart + p.morphDelay + 1.7));
    const a = spherePos(p, t);
    const b = netPos(p, t);
    pos = mix3(a, b, m);
    const lift = Math.sin(Math.PI * m) * 160;
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    pos = [pos[0] + (a[0] / l) * lift, pos[1] + (a[1] / l) * lift, pos[2] + (a[2] / l) * lift];
    const netAlpha = p.node >= 0 ? 1 : p.pulse ? 1 : 0.5;
    alpha = alpha * (1 - m) + netAlpha * m;
    const netSize = p.node >= 0 ? 3.4 + NET.nodes[p.node].size * 1.3 : p.size * 0.85;
    size = size * (1 - m) + netSize * m;
    heat += Math.sin(Math.PI * m) * 0.6;
  }

  // the network steps back while the headline speaks
  const dim = 1 - 0.58 * smooth(prog(t, 10.0, 10.9)) * (1 - smooth(prog(t, 14.4, 15.1)));
  alpha *= dim;

  // 3) implosion into a single point of light
  if (t >= T.collapseStart) {
    const c = easeInQuart(prog(t, T.collapseStart + p.collapseDelay, T.flash));
    pos = rotY(mix3(pos, [0, 0, 0], c), c * 2.4);
    alpha = alpha * (1 - c) + 1 * c;
    heat += c * 1.2;
    size *= 1 - 0.4 * c;
  }

  // 4) aftermath: luminous dust expanding behind the logo
  if (t >= T.flash) {
    const b = easeOutExpo(prog(t, T.flash, T.flash + 3.6));
    const d = p.burstDist * (0.02 + 0.98 * b);
    pos = rotY(
      [p.burstDir[0] * d, p.burstDir[1] * d * 1.25, p.burstDir[2] * d],
      (t - T.flash) * 0.12,
    );
    alpha = (1 - 0.6 * b) * (0.6 + 0.4 * Math.sin(t * 2.2 + p.twinkle));
    size = p.size * 0.9;
    heat = (1 - b) * 1.5;
  }

  // subtle twinkle
  alpha *= 0.82 + 0.18 * Math.sin(t * 4.1 + p.twinkle * 3);
  return { pos, alpha: clamp01(alpha), size, heat };
};

// ------------------------------------------------------------- starfield (parallax)
const STARS: Vec3[] = Array.from({ length: 420 }, (_, i) => {
  const th = rnd(`st-a${i}`) * Math.PI * 2;
  const y = (rnd(`st-y${i}`) * 2 - 1) * 0.9;
  const r = 6000 + rnd(`st-r${i}`) * 4000;
  return [Math.cos(th) * r * Math.sqrt(1 - y * y), y * r * 1.4, Math.sin(th) * r * Math.sqrt(1 - y * y)];
});

// ------------------------------------------------------------- drawing
const drawPoint = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  z: number,
  scale: number,
  size: number,
  alpha: number,
  color: number,
  cam: Cam,
) => {
  const sprites = getSprites();
  const core = Math.max(0.6, size * scale * 1.5);
  const blur = Math.min(70, coc(z, cam));
  const r = Math.sqrt(core * core + blur * blur);
  const energy = Math.max(0.05, (core / r) ** 1.4);
  const a = alpha * energy;
  if (a < 0.004) return;
  ctx.globalAlpha = Math.min(1, a);
  if (blur > 5) {
    const s = r * 2.1;
    ctx.drawImage(sprites.bokeh[color], x - s / 2, y - s / 2, s, s);
  } else {
    const s = r * 6;
    ctx.drawImage(sprites.glow[color], x - s / 2, y - s / 2, s, s);
  }
};

const drawRing3D = (
  ctx: CanvasRenderingContext2D,
  radius: number,
  y: number,
  cam: Cam,
  stroke: string,
  width: number,
) => {
  ctx.beginPath();
  let started = false;
  for (let i = 0; i <= 160; i++) {
    const a = (i / 160) * Math.PI * 2;
    const pr = project([Math.cos(a) * radius, y, Math.sin(a) * radius], cam);
    if (!pr) {
      started = false;
      continue;
    }
    if (!started) {
      ctx.moveTo(pr.x, pr.y);
      started = true;
    } else ctx.lineTo(pr.x, pr.y);
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
};

const SHUTTER = 1 / 30; // streak length: 2 frames of travel, a long filmic shutter
const STREAK_RGB = ["230,241,255", "86,214,255", "255,178,94"];

let bloomA: HTMLCanvasElement | null = null;
let bloomB: HTMLCanvasElement | null = null;

const renderFrame = (ctx: CanvasRenderingContext2D, t: number) => {
  const cam = cameraAt(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, W, H);

  // camera roll around the frame centre
  ctx.translate(540, 930);
  ctx.rotate(cam.roll);
  ctx.translate(-540, -930);
  ctx.globalCompositeOperation = "lighter";

  // far stars: they sell the camera move through parallax
  const starA = 0.55 * smooth(prog(t, 0.2, 2.5)) * (1 - 0.6 * smooth(prog(t, 15.3, 16)));
  for (let i = 0; i < STARS.length; i++) {
    const pr = project(STARS[i], cam);
    if (!pr) continue;
    drawPoint(ctx, pr.x, pr.y, pr.z, pr.scale * 6, 0.7, starA * (0.3 + rnd(`sa${i}`) * 0.7), i % 7 === 0 ? 1 : 0, cam);
  }

  // faint latitude guides on the sphere while it is being scanned
  const guideA = 0.09 * smooth(prog(t, 2.6, 3.6)) * (1 - smooth(prog(t, 5.0, 5.8)));
  if (guideA > 0.002) {
    for (let k = -3; k <= 3; k++) {
      const yy = (k / 4) * SPHERE_RADIUS;
      const rr = Math.sqrt(SPHERE_RADIUS ** 2 - yy * yy);
      drawRing3D(ctx, rr, yy, cam, `rgba(120,210,255,${guideA})`, 1);
    }
  }

  // shockwave that releases the sphere at 5 s
  const sw = prog(t, T.morphStart, T.morphStart + 1.9);
  if (sw > 0 && sw < 1) {
    const rad = SPHERE_RADIUS + 2600 * easeOutExpo(sw);
    const a = (1 - sw) ** 1.6;
    drawRing3D(ctx, rad, 0, cam, `rgba(86,214,255,${0.12 * a})`, 14);
    drawRing3D(ctx, rad, 0, cam, `rgba(230,241,255,${0.55 * a})`, 1.6);
  }

  // network edges, drawn on as the morph completes
  const edgeReveal = prog(t, 5.9, 8.4);
  const edgeFade =
    (1 - 0.62 * smooth(prog(t, 10, 10.9)) * (1 - smooth(prog(t, 14.4, 15)))) *
    (1 - easeInQuart(prog(t, T.collapseStart, 15.75)));
  if (edgeReveal > 0 && edgeFade > 0.01) {
    ctx.lineCap = "round";
    for (let e = 0; e < NET.edges.length; e++) {
      const [ia, ib] = NET.edges[e];
      const local = easeOutCubic(clamp01(edgeReveal * 1.6 - rnd(`ed${e}`) * 0.6));
      if (local <= 0) continue;
      const pa = project(nodePos(ia, t), cam);
      const pbEnd = nodePos(ib, t);
      const pb = project(mix3(nodePos(ia, t), pbEnd, local), cam);
      if (!pa || !pb) continue;
      const z = (pa.z + pb.z) / 2;
      const depthA = clamp01(1.7 - z / 3400);
      const blur = coc(z, cam);
      const a = (0.85 * depthA * edgeFade) / (1 + blur * 0.12);
      if (a < 0.004) continue;
      ctx.strokeStyle = e % 9 === 0 ? `rgba(255,178,94,${a * 1.1})` : `rgba(110,205,255,${a})`;
      ctx.lineWidth = 1.25 + blur * 0.35;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    }
  }

  // particles (+ true motion blur: a streak from where it was 1/30 s ago,
  // seen through the camera of that moment)
  const tPrev = t - SHUTTER;
  const camPrev = cameraAt(tPrev);
  ctx.lineCap = "round";
  for (let i = 0; i < PARTICLES.length; i++) {
    const p = PARTICLES[i];
    const s = particleState(p, t);
    if (s.alpha < 0.005) continue;
    const pr = project(s.pos, cam);
    if (!pr) continue;
    const color = s.heat > 0.55 && p.color === 0 ? 1 : p.color;
    const prev = project(particleState(p, tPrev).pos, camPrev);
    if (prev) {
      const dx = pr.x - prev.x;
      const dy = pr.y - prev.y;
      const l = Math.hypot(dx, dy);
      if (l > 3 && l < 600) {
        const w = Math.max(0.6, s.size * pr.scale * 1.3);
        const g = ctx.createLinearGradient(prev.x, prev.y, pr.x, pr.y);
        const a = Math.min(1, s.alpha * (1 + s.heat) * 0.85 * Math.min(1, 14 / Math.sqrt(l)));
        g.addColorStop(0, `rgba(${STREAK_RGB[color]},0)`);
        g.addColorStop(1, `rgba(${STREAK_RGB[color]},${a})`);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = g;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(pr.x, pr.y);
        ctx.stroke();
      }
    }
    drawPoint(ctx, pr.x, pr.y, pr.z, pr.scale, s.size * (1 + s.heat * 0.6), s.alpha * (1 + s.heat), color, cam);
  }

  // the singularity: a growing core of light during the implosion
  const core = easeInQuart(prog(t, 15.2, T.flash)) * (1 - prog(t, T.flash, T.flash + 0.5));
  if (core > 0) {
    const pr = project([0, 0, 0], cam);
    if (pr) {
      const g = ctx.createRadialGradient(pr.x, pr.y, 0, pr.x, pr.y, 40 + 220 * core);
      g.addColorStop(0, `rgba(255,255,255,${core})`);
      g.addColorStop(0.15, `rgba(170,230,255,${0.7 * core})`);
      g.addColorStop(1, "rgba(86,214,255,0)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.fillRect(pr.x - 300, pr.y - 300, 600, 600);
    }
  }

  // bloom: downsample, blur, add back
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!bloomA) {
    bloomA = document.createElement("canvas");
    bloomA.width = W / 4;
    bloomA.height = H / 4;
    bloomB = document.createElement("canvas");
    bloomB.width = W / 8;
    bloomB.height = H / 8;
  }
  const a = bloomA.getContext("2d")!;
  const b = bloomB!.getContext("2d")!;
  a.globalCompositeOperation = "copy";
  a.filter = "blur(3px)";
  a.drawImage(ctx.canvas, 0, 0, W / 4, H / 4);
  b.globalCompositeOperation = "copy";
  b.filter = "blur(4px)";
  b.drawImage(bloomA, 0, 0, W / 8, H / 8);
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.75;
  ctx.drawImage(bloomA, 0, 0, W, H);
  ctx.globalAlpha = 0.6;
  ctx.drawImage(bloomB!, 0, 0, W, H);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
};

export const ParticleField: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const t = frame / fps;

  useLayoutEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) renderFrame(ctx, t);
  }, [t]);

  return (
    <AbsoluteFill>
      <canvas ref={ref} width={W} height={H} style={{ width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
};
