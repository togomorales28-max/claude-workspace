// Owns the Three.js renderer, scene, lighting, stadium, player/ball models and the camera rig.
// Consumes WorldView snapshots from the simulation (live or replay) and draws them.
import * as THREE from 'three';
import type { Team, UniformKey } from '../data/teams';
import type { TeamIdx } from '../sim/Rules';
import type { WorldView } from '../sim/types';
import { CameraRig, type CamTarget } from './CameraRig';
import { BallModel, PlayerModel, makeUniformMaterials, type UniformMaterials } from './PlayerModel';
import { QUALITY, Stadium, blobShadowTexture, type QualityProfile } from './Stadium';

export class GameRenderer {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly rig: CameraRig;
  readonly stadium: Stadium;
  quality: QualityProfile;
  private models = new Map<string, PlayerModel>();
  private uniforms: [UniformMaterials | null, UniformMaterials | null] = [null, null];
  private ball = new BallModel();
  private ring: THREE.Mesh;
  private landing: THREE.Mesh;
  private blobs: THREE.InstancedMesh;
  private sun: THREE.DirectionalLight;
  private time = 0;
  private scale = 1;
  private fpsAcc = 0; private fpsFrames = 0; private lowFor = 0; private highFor = 0;
  private teams: [Team | null, Team | null] = [null, null];

  constructor(canvas: HTMLCanvasElement, qualityName: QualityProfile['name']) {
    this.quality = QUALITY[qualityName];
    const lowEnd = qualityName === 'low';
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowEnd, powerPreference: 'high-performance', alpha: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = this.quality.shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene.background = new THREE.Color(0x04060b);
    this.scene.fog = new THREE.Fog(0x04060b, 140, 420);

    this.rig = new CameraRig(1);
    this.stadium = new Stadium(this.renderer, this.quality);
    this.scene.add(this.stadium.group);

    const hemi = new THREE.HemisphereLight(0xb8c8ff, 0x1a2a18, 1.25);
    this.scene.add(hemi);
    this.scene.add(new THREE.AmbientLight(0x404858, 0.6));
    this.sun = new THREE.DirectionalLight(0xffffff, 2.1);
    this.sun.position.set(25, 60, 30);
    this.sun.castShadow = this.quality.shadows;
    this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera;
    sc.left = -28; sc.right = 28; sc.top = 28; sc.bottom = -28; sc.near = 10; sc.far = 140;
    this.sun.shadow.bias = -0.0008;
    this.scene.add(this.sun, this.sun.target);
    const fill = new THREE.DirectionalLight(0x9db8ff, 0.7);
    fill.position.set(-40, 50, -30);
    this.scene.add(fill);

    const ringGeo = new THREE.RingGeometry(0.55, 0.75, 28);
    ringGeo.rotateX(-Math.PI / 2);
    this.ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x2f8cff, transparent: true, opacity: 0.95, depthWrite: false }));
    this.ring.position.y = 0.04;
    this.ring.renderOrder = 3;
    this.scene.add(this.ring);
    const landGeo = new THREE.RingGeometry(0.6, 0.9, 24);
    landGeo.rotateX(-Math.PI / 2);
    this.landing = new THREE.Mesh(landGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false }));
    this.landing.position.y = 0.05;
    this.landing.renderOrder = 3;
    this.scene.add(this.landing);

    const blobGeo = new THREE.PlaneGeometry(1.4, 1.4);
    blobGeo.rotateX(-Math.PI / 2);
    this.blobs = new THREE.InstancedMesh(blobGeo, new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false }), 32);
    this.blobs.renderOrder = 1;
    this.blobs.frustumCulled = false;
    this.scene.add(this.blobs);
    this.scene.add(this.ball.root);
    this.resize();
  }

  setQuality(name: QualityProfile['name']) {
    this.quality = QUALITY[name];
    this.scale = 1;
    this.renderer.shadowMap.enabled = this.quality.shadows;
    this.sun.castShadow = this.quality.shadows;
    this.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true; });
    this.resize();
  }

  setTeams(home: Team, homeUni: UniformKey, away: Team, awayUni: UniformKey) {
    this.teams = [home, away];
    this.uniforms = [makeUniformMaterials(home.uniforms[homeUni]), makeUniformMaterials(away.uniforms[awayUni])];
    for (const m of this.models.values()) this.scene.remove(m.root);
    this.models.clear();
    this.stadium.setTeams(home, away);
  }

  team(i: TeamIdx) { return this.teams[i]; }

  private art: THREE.Group | null = null;
  /** Madden-style play art drawn on the grass before the snap. */
  setPlayArt(lines: { pts: { x: number; z: number }[]; color: string; block?: boolean }[] | null) {
    if (this.art) { this.scene.remove(this.art); this.art.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose(); }); this.art = null; }
    if (!lines || !lines.length) return;
    const g = new THREE.Group();
    for (const l of lines) {
      const mat = new THREE.MeshBasicMaterial({ color: l.color, transparent: true, opacity: 0.85, depthWrite: false });
      for (let i = 0; i < l.pts.length - 1; i++) {
        const a = l.pts[i], b = l.pts[i + 1];
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        if (len < 0.05) continue;
        const seg = new THREE.Mesh(new THREE.PlaneGeometry(len, l.block ? 0.12 : 0.22).rotateX(-Math.PI / 2), mat);
        seg.position.set((a.x + b.x) / 2, 0.06, (a.z + b.z) / 2);
        seg.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
        seg.renderOrder = 4;
        g.add(seg);
      }
      const end = l.pts[l.pts.length - 1], prev = l.pts[l.pts.length - 2];
      if (end && prev && !l.block) {
        const head = new THREE.Mesh(new THREE.CircleGeometry(0.55, 3).rotateX(-Math.PI / 2), mat);
        head.position.set(end.x, 0.065, end.z);
        head.rotation.y = -Math.atan2(end.z - prev.z, end.x - prev.x);
        head.renderOrder = 4;
        g.add(head);
      }
    }
    this.art = g;
    this.scene.add(g);
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, this.quality.pixelRatio) * this.scale;
    this.renderer.setPixelRatio(Math.max(0.5, pr));
    this.renderer.setSize(w, h, false);
    this.rig.camera.aspect = w / h;
    this.rig.camera.fov = w / h < 0.9 ? 68 : 52;
    this.rig.camera.updateProjectionMatrix();
  }

  /** Draw a world snapshot. */
  sync(view: WorldView | null, dt: number, opts: { userId?: string | null; landing?: { x: number; z: number } | null } = {}) {
    const seen = new Set<string>();
    const m4 = new THREE.Matrix4();
    let blobN = 0;
    if (view) {
      for (const p of view.players) {
        seen.add(p.id);
        let model = this.models.get(p.id);
        if (!model) {
          const mats = this.uniforms[p.team];
          if (!mats) continue;
          model = new PlayerModel(p, mats, this.quality.shadows);
          this.models.set(p.id, model);
          this.scene.add(model.root);
        }
        model.root.visible = true;
        model.update(p, dt);
        if (!this.quality.shadows && blobN < 32) {
          m4.makeTranslation(p.x, 0.03, p.z);
          this.blobs.setMatrixAt(blobN++, m4);
        }
        if (opts.userId && p.id === opts.userId) {
          this.ring.visible = true;
          this.ring.position.x = p.x; this.ring.position.z = p.z;
        }
      }
      const b = view.ball;
      this.ball.update(b.x, b.y, b.z, b.yaw, b.pitch, b.spin, b.visible);
      if (!this.quality.shadows && blobN < 32 && b.visible && b.y > 0.3) {
        const s = Math.max(0.15, 0.35 - b.y * 0.02);
        m4.makeScale(s, 1, s).setPosition(b.x, 0.03, b.z);
        this.blobs.setMatrixAt(blobN++, m4);
      }
      this.sun.target.position.set(b.x, 0, b.z * 0.5);
      this.sun.position.set(b.x + 25, 60, b.z * 0.5 + 30);
    } else this.ball.root.visible = false;
    this.blobs.count = blobN;
    this.blobs.instanceMatrix.needsUpdate = true;
    for (const [id, m] of this.models) if (!seen.has(id)) m.root.visible = false;
    if (!opts.userId || !view) this.ring.visible = false;
    this.ring.rotation.y += dt * 2;
    if (opts.landing) {
      this.landing.visible = true;
      this.landing.position.x = opts.landing.x; this.landing.position.z = opts.landing.z;
      const s = 1 + Math.sin(this.time * 10) * 0.12;
      this.landing.scale.set(s, 1, s);
    } else this.landing.visible = false;
  }

  render(dt: number, target: CamTarget) {
    this.time += dt;
    this.stadium.update(dt, this.time);
    this.rig.update(dt, target);
    this.renderer.render(this.scene, this.rig.camera);
    this.adaptResolution(dt);
  }

  /** Dynamic resolution: keep the frame rate up on weaker devices. */
  private adaptResolution(dt: number) {
    this.fpsAcc += dt; this.fpsFrames++;
    if (this.fpsAcc < 1) return;
    const fps = this.fpsFrames / this.fpsAcc;
    this.fpsAcc = 0; this.fpsFrames = 0;
    if (document.hidden) return;
    if (fps < 42) { this.lowFor++; this.highFor = 0; } else if (fps > 57) { this.highFor++; this.lowFor = 0; } else { this.lowFor = 0; this.highFor = 0; }
    if (this.lowFor >= 2 && this.scale > 0.55) { this.scale = Math.max(0.55, this.scale - 0.15); this.lowFor = 0; this.resize(); }
    else if (this.highFor >= 5 && this.scale < 1) { this.scale = Math.min(1, this.scale + 0.1); this.highFor = 0; this.resize(); }
  }

  get fps() { return this.fpsFrames; }

  project(x: number, y: number, z: number): { x: number; y: number; visible: boolean } {
    const v = new THREE.Vector3(x, y, z).project(this.rig.camera);
    return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight, visible: v.z < 1 && v.z > -1 };
  }
}
