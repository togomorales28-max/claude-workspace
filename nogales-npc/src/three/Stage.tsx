import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import {useFrame, useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {SceneStart, baseGlitch} from '../lib/glitch';
import {V3} from '../lib/anim';

export type SkyPreset = 'day' | 'golden' | 'dusk' | 'void' | 'interior';

const SKIES: Record<SkyPreset, {top: string; hor: string; bot: string; fog: string; hemiSky: string; hemiGround: string; sun: string; sunI: number; hemiI: number}> = {
  day: {top: '#3d8fe0', hor: '#cfe9f7', bot: '#e9dcc0', fog: '#cfe2ee', hemiSky: '#bfe0ff', hemiGround: '#8a6a4a', sun: '#fff1d6', sunI: 3.0, hemiI: 1.0},
  golden: {top: '#3a4f96', hor: '#ffb066', bot: '#f6c08a', fog: '#f0b07a', hemiSky: '#ffd0a0', hemiGround: '#6a4a3a', sun: '#ffb46a', sunI: 3.6, hemiI: 0.75},
  dusk: {top: '#1a0f2e', hor: '#b2304a', bot: '#3a1020', fog: '#5a1a30', hemiSky: '#ff6a7a', hemiGround: '#200a10', sun: '#ff5a5a', sunI: 2.4, hemiI: 0.6},
  void: {top: '#05060a', hor: '#101830', bot: '#000000', fog: '#0a0f1e', hemiSky: '#5a7aff', hemiGround: '#000000', sun: '#9ab0ff', sunI: 1.6, hemiI: 0.4},
  interior: {top: '#e8d8b8', hor: '#e8d8b8', bot: '#d8c8a8', fog: '#e8d8b8', hemiSky: '#fff1d6', hemiGround: '#7a5a3a', sun: '#fff0d0', sunI: 1.6, hemiI: 1.1},
};

export type StageProps = {
  cam: {pos: V3; look: V3; fov?: number; roll?: number};
  sky?: SkyPreset;
  sun?: V3; // direccion/posicion relativa del sol
  shadowCenter?: V3;
  shadowSize?: number;
  fogNear?: number;
  fogFar?: number;
  glitch?: number;
  pixel?: number;
  invert?: number;
  tint?: V3;
  vignette?: number;
  exposure?: number;
  children: React.ReactNode;
};

const vert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const frag = /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uAmt;
uniform float uSeed;
uniform vec2 uRes;
uniform float uVig;
uniform vec3 uTint;
uniform float uPixel;
uniform float uInvert;
varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  vec2 uv = vUv;
  float a = uAmt;
  if (uPixel > 0.5) { vec2 g = uRes / uPixel; uv = (floor(uv * g) + 0.5) / g; }
  // desplazamiento por franjas horizontales
  float rows = mix(10.0, 46.0, h(vec2(uSeed, 1.7)));
  float row = floor(uv.y * rows);
  float r = h(vec2(row, uSeed));
  if (r < a * 0.45) { uv.x += (h(vec2(row, uSeed + 3.1)) - 0.5) * 0.22 * a; }
  // bloques corruptos
  vec2 blk = floor(uv * vec2(7.0, 12.0));
  float rb = h(blk + vec2(uSeed * 0.37, uSeed * 0.11));
  if (rb < a * 0.07) { uv += (vec2(h(blk + 2.0), h(blk + 5.0)) - 0.5) * 0.08; }
  float split = 0.0012 + 0.028 * a * (0.6 + 0.4 * h(vec2(uSeed, 9.0)));
  vec3 col;
  col.r = texture2D(tDiffuse, uv + vec2(split, split * 0.2)).r;
  col.g = texture2D(tDiffuse, uv).g;
  col.b = texture2D(tDiffuse, uv - vec2(split, 0.0)).b;
  if (rb < a * 0.035) { col = vec3(dot(col, vec3(0.33))) * vec3(0.2, 1.4, 1.1); }
  if (rb > 1.0 - a * 0.02) { col = vec3(1.2, 0.1, 0.5) * dot(col, vec3(0.33)) * 2.0; }
  // scanlines
  col *= 1.0 - (0.04 + 0.12 * a) * step(0.5, fract(vUv.y * uRes.y / 6.0)) * step(0.01, a);
  // grano
  col += (h(vUv * uRes + uSeed) - 0.5) * (0.008 + 0.07 * a);
  // vineta cinematografica
  vec2 d = vUv - 0.5;
  col *= 1.0 - uVig * dot(d * vec2(1.0, 0.8), d * vec2(1.0, 0.8)) * 2.2;
  col *= uTint;
  col = mix(col, vec3(1.0) - col, uInvert);
  gl_FragColor = vec4(max(col, 0.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** Toma el control del render: camara + post-proceso (glitch, vineta, gradacion) */
const Renderer: React.FC<Omit<StageProps, 'children' | 'sky'>> = (p) => {
  const {gl, scene, camera, size} = useThree();
  const frame = useCurrentFrame();
  const props = useRef(p);
  props.current = p;
  const frameRef = useRef(frame);
  frameRef.current = frame;

  const {rt, quadScene, quadCam, material} = useMemo(() => {
    const dpr = gl.getPixelRatio();
    const rt = new THREE.WebGLRenderTarget(size.width * dpr, size.height * dpr, {
      type: THREE.HalfFloatType,
      samples: 4,
    });
    const material = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: {
        tDiffuse: {value: rt.texture},
        uAmt: {value: 0},
        uSeed: {value: 0},
        uRes: {value: new THREE.Vector2(size.width, size.height)},
        uVig: {value: 0.55},
        uTint: {value: new THREE.Vector3(1, 1, 1)},
        uPixel: {value: 0},
        uInvert: {value: 0},
      },
      depthTest: false,
      depthWrite: false,
    });
    material.toneMapped = true;
    const quadScene = new THREE.Scene();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    quadScene.add(quad);
    const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    return {rt, quadScene, quadCam, material};
  }, [gl, size.width, size.height]);

  useFrame(() => {
    const c = props.current;
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(...c.cam.pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(...c.cam.look);
    if (c.cam.roll) cam.rotateZ(c.cam.roll);
    cam.fov = c.cam.fov ?? 40;
    cam.near = 0.1;
    cam.far = 600;
    cam.aspect = size.width / size.height;
    cam.updateProjectionMatrix();

    gl.toneMappingExposure = c.exposure ?? 1;
    gl.setRenderTarget(rt);
    gl.clear();
    gl.render(scene, cam);
    gl.setRenderTarget(null);
    const f = frameRef.current;
    const u = material.uniforms;
    u.uAmt.value = c.glitch ?? 0;
    u.uSeed.value = (Math.floor(f / 2) * 13.37) % 1000;
    u.uVig.value = c.vignette ?? 0.55;
    u.uTint.value.set(...(c.tint ?? [1, 1, 1]));
    u.uPixel.value = c.pixel ?? 0;
    u.uInvert.value = c.invert ?? 0;
    gl.render(quadScene, quadCam);
  }, 1);
  return null;
};

const skyVert = /* glsl */ `
varying vec3 vPos;
void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const skyFrag = /* glsl */ `
uniform vec3 top; uniform vec3 hor; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol;
varying vec3 vPos;
void main(){
  float y = vPos.y;
  vec3 c = y > 0.0 ? mix(hor, top, pow(clamp(y * 1.4, 0.0, 1.0), 0.7)) : mix(hor, bot, clamp(-y * 3.0, 0.0, 1.0));
  float s = max(dot(normalize(vPos), normalize(sunDir)), 0.0);
  c += sunCol * (pow(s, 600.0) * 3.0 + pow(s, 12.0) * 0.25);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}
`;

const Sky: React.FC<{preset: SkyPreset; sun: V3}> = ({preset, sun}) => {
  const s = SKIES[preset];
  const m = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVert,
        fragmentShader: skyFrag,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: {value: new THREE.Color(s.top)},
          hor: {value: new THREE.Color(s.hor)},
          bot: {value: new THREE.Color(s.bot)},
          sunDir: {value: new THREE.Vector3(...sun)},
          sunCol: {value: new THREE.Color(s.sun)},
        },
      }),
    [preset, sun[0], sun[1], sun[2]],
  );
  return (
    <mesh material={m} renderOrder={-1}>
      <sphereGeometry args={[500, 32, 16]} />
    </mesh>
  );
};

const Lights: React.FC<{preset: SkyPreset; sun: V3; center: V3; size: number}> = ({preset, sun, center, size}) => {
  const s = SKIES[preset];
  const light = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const len = Math.hypot(...sun);
  const dir: V3 = [sun[0] / len, sun[1] / len, sun[2] / len];
  const pos: V3 = [center[0] + dir[0] * 60, center[1] + dir[1] * 60, center[2] + dir[2] * 60];
  target.position.set(...center);
  target.updateMatrixWorld();
  return (
    <>
      <hemisphereLight args={[s.hemiSky, s.hemiGround, s.hemiI]} />
      <ambientLight intensity={0.12} />
      <primitive object={target} />
      <directionalLight
        ref={light}
        position={pos}
        target={target}
        color={s.sun}
        intensity={s.sunI}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-size}
        shadow-camera-right={size}
        shadow-camera-top={size}
        shadow-camera-bottom={-size}
        shadow-camera-near={1}
        shadow-camera-far={160}
      />
      {/* luz de relleno/contra (rim) para look cinematografico */}
      <directionalLight position={[center[0] - dir[0] * 40, center[1] + 20, center[2] - dir[2] * 40]} intensity={0.6} color={preset === 'golden' ? '#7aa0ff' : '#cfe0ff'} />
    </>
  );
};

/** Escenario 3D completo: canvas vertical + luces + cielo + post-proceso */
export const Stage: React.FC<StageProps> = ({
  children,
  sky = 'day',
  sun = [30, 40, 25],
  shadowCenter = [0, 0, 0],
  shadowSize = 25,
  fogNear = 60,
  fogFar = 320,
  ...rest
}) => {
  const {width, height} = useVideoConfig();
  const s = SKIES[sky];
  const start = React.useContext(SceneStart);
  const f = useCurrentFrame();
  const g = Math.min(1, Math.max(rest.glitch ?? 0, baseGlitch(start + f)));
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows={{type: THREE.PCFSoftShadowMap}}
      gl={{antialias: false, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace, preserveDrawingBuffer: true}}
      dpr={1}
      camera={{fov: 40, near: 0.1, far: 600, position: [0, 2, 10]}}
      style={{position: 'absolute', inset: 0}}
    >
      <fog attach="fog" args={[s.fog, fogNear, fogFar]} />
      <Sky preset={sky} sun={sun} />
      <Lights preset={sky} sun={sun} center={shadowCenter} size={shadowSize} />
      {children}
      <Renderer {...rest} glitch={g} />
    </ThreeCanvas>
  );
};
