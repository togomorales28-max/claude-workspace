import { Easing, interpolate } from "remotion";
import { noise1, Vec3, rotX, rotY } from "./math";

const io = Easing.bezier(0.45, 0, 0.2, 1);
const opts = { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: io } as const;

export const FOCAL = 1150;
export const CX = 540;
export const CY = 930;

export type Cam = {
  yaw: number;
  pitch: number;
  roll: number;
  dist: number;
  focus: number; // focus distance from camera
  aperture: number; // bigger = shallower depth of field
};

export const cameraAt = (t: number): Cam => {
  // slow orbit, accelerating through the morph and into the implosion
  const yaw =
    0.16 * t +
    interpolate(t, [5, 10], [0, 1.05], opts) +
    interpolate(t, [14.6, 16], [0, 1.25], { ...opts, easing: Easing.in(Easing.cubic) }) +
    interpolate(t, [16, 20], [0, 0.35], { ...opts, easing: Easing.out(Easing.cubic) });

  const pitch = interpolate(t, [0, 5, 9, 15, 16], [-0.36, -0.14, 0.2, 0.08, 0], opts);

  const dist = interpolate(
    t,
    [0, 4.7, 5.6, 9.6, 15, 15.9, 20],
    [2750, 1560, 1520, 2420, 2780, 1750, 1950],
    opts,
  );

  // impact-weighted handheld drift
  const shakeAmp =
    0.004 +
    0.018 * Math.exp(-Math.max(0, t - 5) * 3.5) * (t >= 5 ? 1 : 0) +
    0.04 * Math.exp(-Math.max(0, t - 16) * 2.8) * (t >= 16 ? 1 : 0);
  const shY = noise1(t * 1.3, 1) * shakeAmp;
  const shP = noise1(t * 1.1, 2) * shakeAmp;

  const roll = 0.03 * Math.sin(t * 0.35) + noise1(t * 0.7, 3) * shakeAmp * 0.6;

  // rack focus: during the headline the network falls out of focus
  const focusPull = interpolate(t, [9.8, 10.9, 14.3, 15.2], [0, 1, 1, 0], opts);
  const focus = dist - 950 * focusPull;
  const aperture = 16 + 22 * focusPull;

  return { yaw: yaw + shY, pitch: pitch + shP, roll, dist, focus, aperture };
};

export type Projected = { x: number; y: number; z: number; scale: number };

export const project = (p: Vec3, cam: Cam): Projected | null => {
  const r = rotX(rotY(p, -cam.yaw), cam.pitch);
  const z = r[2] + cam.dist;
  if (z < 60) return null;
  const s = FOCAL / z;
  return { x: CX + r[0] * s, y: CY + r[1] * s, z, scale: s };
};

/** circle-of-confusion radius in px */
export const coc = (z: number, cam: Cam) =>
  cam.aperture * FOCAL * Math.abs(1 / cam.focus - 1 / z);
