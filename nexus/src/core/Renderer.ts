import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { save, type Quality } from './Save';
export const QUALITY: Record<Quality, { ratio: number; shadow: number; post: boolean; msaa: number; particles: number; lights: number; rain: number; far: number; traffic: number; debris: number; tex: number }> = {
  bajo: { ratio: .8, shadow: 0, post: false, msaa: 0, particles: 700, lights: 1, rain: 500, far: 420, traffic: 30, debris: 24, tex: 1024 },
  medio: { ratio: 1, shadow: 1024, post: true, msaa: 0, particles: 1600, lights: 2, rain: 1400, far: 700, traffic: 80, debris: 48, tex: 2048 },
  alto: { ratio: 1.75, shadow: 2048, post: true, msaa: 4, particles: 3200, lights: 4, rain: 3000, far: 950, traffic: 160, debris: 90, tex: 2048 },
};
const Grade = {
  uniforms: { tDiffuse: { value: null }, uAb: { value: 0 }, uFlash: { value: 0 }, uFlashC: { value: new THREE.Color(1, 1, 1) }, uDesat: { value: 0 }, uHurt: { value: 0 }, uSpeed: { value: 0 }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float uAb,uFlash,uDesat,uHurt,uSpeed,uTime;uniform vec3 uFlashC;varying vec2 vUv;
  float h(float n){return fract(sin(n)*43758.5);}
  void main(){vec2 d=vUv-.5;float r2=dot(d,d);vec2 o=d*r2*(.012+uAb*.12);vec3 c=vec3(texture2D(tDiffuse,vUv-o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv+o).b);
  float l=dot(c,vec3(.25,.65,.1));c=mix(c,vec3(l)*vec3(.85,.9,1.15),uDesat);
  c=mix(c*vec3(.93,.99,1.10),c*vec3(1.07,1.01,.93),smoothstep(.0,.6,l)); c=mix(vec3(l),c,1.10);
  float a=atan(d.y,d.x);float s=step(.86,h(floor(a*46.)+floor(uTime*18.)*7.))*smoothstep(.12,.42,r2)*uSpeed;c+=s*.22;
  c*=1.-smoothstep(.16,.62,r2)*.62;c=mix(c,vec3(.75,.03,.05)*(.4+l),uHurt*smoothstep(.06,.45,r2));c=mix(c,uFlashC,clamp(uFlash,0.,1.));gl_FragColor=vec4(c,1.);}`,
};
export class Renderer {
  gl: THREE.WebGLRenderer; composer?: EffectComposer; private rp?: RenderPass; bloom?: UnrealBloomPass; grade?: ShaderPass; q = QUALITY[save.settings.quality]; scale = 1; private acc = 0; private frames = 0; fps = 60;
  fx = { ab: 0, flash: 0, flashC: new THREE.Color(1, 1, 1), desat: 0, hurt: 0, speed: 0 }; private good = 0;
  constructor(public canvas: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: save.settings.quality === 'bajo' ? false : false, powerPreference: 'high-performance', stencil: false });
    this.gl.toneMapping = THREE.ACESFilmicToneMapping; this.gl.toneMappingExposure = 1.05; this.gl.shadowMap.type = THREE.PCFShadowMap; addEventListener('resize', () => this.resize()); this.apply();
  }
  apply() { this.q = QUALITY[save.settings.quality]; this.gl.shadowMap.enabled = this.q.shadow > 0; this.scale = 1; this.composer?.dispose(); this.composer = undefined; this.resize(); }
  get size() { return { w: innerWidth, h: innerHeight }; }
  resize() {
    const { w, h } = this.size, pr = Math.min(devicePixelRatio, this.q.ratio) * (this.q.ratio < 1 && devicePixelRatio > 1 ? 1.15 : 1) * this.scale; this.gl.setPixelRatio(pr); this.gl.setSize(w, h, false);
    if (this.composer) { this.composer.setPixelRatio(pr); this.composer.setSize(w, h); }
  }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, time: number) {
    const a = innerWidth / innerHeight; if (cam.aspect !== a) { cam.aspect = a; cam.updateProjectionMatrix(); }
    const veil = document.getElementById('veil')!; if (!this.q.post) { veil.style.background = `#${this.fx.flashC.getHexString()}`; veil.style.opacity = String(Math.min(1, this.fx.flash)); this.gl.render(scene, cam); return; }
    if (veil.style.opacity !== '0') veil.style.opacity = '0';
    if (!this.composer) {
      const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: this.q.msaa }); this.composer = new EffectComposer(this.gl, t); this.rp = new RenderPass(scene, cam); this.composer.addPass(this.rp);
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .2, .45, 1.25); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass()); this.grade = new ShaderPass(Grade); this.composer.addPass(this.grade); this.resize();
    }
    this.rp!.scene = scene; this.rp!.camera = cam; const u = this.grade!.uniforms, f = this.fx; u.uAb.value = f.ab; u.uFlash.value = f.flash; u.uFlashC.value = f.flashC; u.uDesat.value = f.desat; u.uHurt.value = f.hurt; u.uSpeed.value = f.speed; u.uTime.value = time; this.composer.render();
  }
  /** resolución dinámica: baja si no se alcanzan ~45 fps, sube con margen */
  monitor(dt: number) {
    this.acc += dt; this.frames++; if (this.acc < 1) return; this.fps = this.frames / this.acc; this.acc = this.frames = 0; if (!save.settings.dynRes) return;
    if (this.fps < 45 && this.scale > .55) { this.scale = Math.max(.55, this.scale - .1); this.good = 0; this.resize(); } else if (this.fps > 57 && this.scale < 1 && ++this.good > 6) { this.good = 0; this.scale = Math.min(1, this.scale + .05); this.resize(); }
  }
}
