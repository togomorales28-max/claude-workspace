// The stadium: field, stands with an animated instanced crowd, light towers, goal posts,
// giant scoreboards, line-of-scrimmage markers and celebration fireworks.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FIELD } from '../core/math';
import type { Team } from '../data/teams';
import { drawLogo } from '../data/logo';
import { createFieldTexture, TEX_LEN, TEX_WID } from './FieldTexture';

export interface QualityProfile {
  name: 'low' | 'medium' | 'high';
  pixelRatio: number;
  shadows: boolean;
  crowdDensity: number;
  fieldTex: number;
}

export const QUALITY: Record<QualityProfile['name'], QualityProfile> = {
  low: { name: 'low', pixelRatio: 0.85, shadows: false, crowdDensity: 0.3, fieldTex: 2048 },
  medium: { name: 'medium', pixelRatio: 1.25, shadows: false, crowdDensity: 0.6, fieldTex: 2048 },
  high: { name: 'high', pixelRatio: 2, shadows: true, crowdDensity: 1, fieldTex: 4096 },
};

export interface ScoreboardData {
  home: Team; away: Team; homeScore: number; awayScore: number; quarter: string; clock: string; down: string; message?: string;
}

export class Stadium {
  readonly group = new THREE.Group();
  private field!: THREE.Mesh;
  private fieldMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  private crowdMat!: THREE.MeshLambertMaterial;
  private crowdUniforms = { uTime: { value: 0 }, uHype: { value: 0.25 } };
  private crowd: THREE.InstancedMesh | null = null;
  private boardCanvas = document.createElement('canvas');
  private boardTex: THREE.CanvasTexture;
  private losLine: THREE.Mesh;
  private fdLine: THREE.Mesh;
  private fireworks: { pts: THREE.Points; vel: Float32Array; life: number }[] = [];
  private hype = 0.25;
  private hypeTarget = 0.25;
  private quality: QualityProfile;
  private renderer: THREE.WebGLRenderer;
  private home: Team | null = null;
  private crowdColors: THREE.Color[] = [];

  constructor(renderer: THREE.WebGLRenderer, quality: QualityProfile) {
    this.renderer = renderer;
    this.quality = quality;
    this.boardCanvas.width = 1024; this.boardCanvas.height = 512;
    this.boardTex = new THREE.CanvasTexture(this.boardCanvas);
    this.boardTex.colorSpace = THREE.SRGBColorSpace;

    this.buildGround();
    this.buildStands();
    this.buildLights();
    this.buildGoalPosts();
    this.buildScoreboards();

    const lineGeo = new THREE.PlaneGeometry(0.28, FIELD.halfWidth * 2);
    lineGeo.rotateX(-Math.PI / 2);
    this.losLine = new THREE.Mesh(lineGeo, new THREE.MeshBasicMaterial({ color: 0x2f7dff, transparent: true, opacity: 0.85, depthWrite: false }));
    this.fdLine = new THREE.Mesh(lineGeo, new THREE.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: 0.85, depthWrite: false }));
    this.losLine.position.y = this.fdLine.position.y = 0.025;
    this.losLine.renderOrder = this.fdLine.renderOrder = 2;
    this.group.add(this.losLine, this.fdLine);
    this.setMarkers(null, null);
  }

  private buildGround() {
    const geo = new THREE.PlaneGeometry(TEX_LEN, TEX_WID);
    geo.rotateX(-Math.PI / 2);
    this.field = new THREE.Mesh(geo, this.fieldMat);
    this.field.receiveShadow = true;
    this.group.add(this.field);
    // apron / track around the field
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(170, 110).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x16351d }));
    apron.position.y = -0.02;
    apron.receiveShadow = true;
    this.group.add(apron);
    // sideline team areas
    const box = new THREE.Mesh(new THREE.PlaneGeometry(40, 4).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x0d0f13 }));
    for (const z of [-36.5, 36.5]) { const b = box.clone(); b.position.set(0, -0.01, z); this.group.add(b); }
  }

  private buildStands() {
    const concrete: THREE.BufferGeometry[] = [];
    const seats: { x: number; y: number; z: number; ry: number }[] = [];
    const rows = 22, rowDepth = 1.25, rise = 0.8, base = 2.2;
    const addSide = (len: number, inner: number, axis: 'x' | 'z', sign: number) => {
      for (let r = 0; r < rows; r++) {
        const h = base + r * rise;
        const d = inner + r * rowDepth;
        const g = new THREE.BoxGeometry(axis === 'x' ? len : rowDepth, h, axis === 'x' ? rowDepth : len);
        if (axis === 'x') g.translate(0, h / 2, sign * (d + rowDepth / 2));
        else g.translate(sign * (d + rowDepth / 2), h / 2, 0);
        concrete.push(g);
        const n = Math.floor((len / 0.95) * this.quality.crowdDensity);
        for (let i = 0; i < n; i++) {
          if (Math.random() < 0.06) continue; // a few empty seats
          const t = (i + 0.5) / n - 0.5;
          const along = t * (len - 2);
          const across = sign * (d + rowDepth * 0.55);
          seats.push(axis === 'x'
            ? { x: along, y: h, z: across, ry: sign > 0 ? Math.PI : 0 }
            : { x: across, y: h, z: along, ry: sign > 0 ? -Math.PI / 2 : Math.PI / 2 });
        }
      }
      // back wall & roof fascia with light strip
      const top = base + rows * rise;
      const back = inner + rows * rowDepth;
      const wall = new THREE.BoxGeometry(axis === 'x' ? len + 6 : 1, 6, axis === 'x' ? 1 : len + 6);
      if (axis === 'x') wall.translate(0, top + 3, sign * (back + 0.5)); else wall.translate(sign * (back + 0.5), top + 3, 0);
      concrete.push(wall);
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(axis === 'x' ? len : 0.3, 0.35, axis === 'x' ? 0.3 : len),
        new THREE.MeshBasicMaterial({ color: 0x5aa2ff }),
      );
      if (axis === 'x') strip.position.set(0, top + 5.2, sign * (back - 0.1)); else strip.position.set(sign * (back - 0.1), top + 5.2, 0);
      this.group.add(strip);
      // field-level wall with LED ribbon
      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(axis === 'x' ? len : 0.2, 1.1, axis === 'x' ? 0.2 : len),
        new THREE.MeshBasicMaterial({ color: 0x0b1a33 }),
      );
      if (axis === 'x') ribbon.position.set(0, 1.6, sign * (inner - 0.05)); else ribbon.position.set(sign * (inner - 0.05), 1.6, 0);
      ribbon.name = 'ribbon';
      this.group.add(ribbon);
    };
    addSide(126, 40, 'x', 1);
    addSide(126, 40, 'x', -1);
    addSide(76, 70, 'z', 1);
    addSide(76, 70, 'z', -1);
    const merged = mergeGeometries(concrete, false);
    concrete.forEach((g) => g.dispose());
    if (merged) {
      const stands = new THREE.Mesh(merged, new THREE.MeshLambertMaterial({ color: 0x2a2f38 }));
      stands.receiveShadow = false;
      this.group.add(stands);
    }

    // crowd
    const person = new THREE.BoxGeometry(0.5, 0.85, 0.35);
    person.translate(0, 0.42, 0);
    const seed = new Float32Array(seats.length);
    for (let i = 0; i < seats.length; i++) seed[i] = Math.random();
    person.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
    this.crowdMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const u = this.crowdUniforms;
    this.crowdMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = u.uTime;
      shader.uniforms.uHype = u.uHype;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aSeed;\nuniform float uTime;\nuniform float uHype;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float ph = uTime * (2.5 + aSeed * 4.0) + aSeed * 61.0;
          float jump = max(0.0, sin(ph)) * uHype * (0.25 + aSeed * 0.35);
          transformed.y += jump;
          transformed.x += sin(ph * 0.5) * 0.05 * uHype;`);
    };
    const crowd = new THREE.InstancedMesh(person, this.crowdMat, Math.max(1, seats.length));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    seats.forEach((st, i) => {
      q.setFromAxisAngle(up, st.ry);
      const k = 0.9 + Math.random() * 0.25;
      sc.set(k, k, k);
      m.compose(new THREE.Vector3(st.x, st.y, st.z), q, sc);
      crowd.setMatrixAt(i, m);
    });
    crowd.frustumCulled = false;
    this.crowd = crowd;
    this.group.add(crowd);
  }

  private buildLights() {
    const glowTex = radialTexture();
    const glowMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xdbe8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 52, 8), new THREE.MeshLambertMaterial({ color: 0x3b4250 }));
      mast.position.set(sx * 74, 26, sz * 52);
      this.group.add(mast);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 1.2), new THREE.MeshBasicMaterial({ color: 0xf4f8ff }));
      bank.position.set(sx * 74, 53, sz * 52);
      bank.lookAt(0, 0, 0);
      this.group.add(bank);
      const glow = new THREE.Sprite(glowMat);
      glow.position.copy(bank.position);
      glow.scale.set(34, 34, 1);
      this.group.add(glow);
    }
  }

  private buildGoalPosts() {
    const mat = new THREE.MeshLambertMaterial({ color: 0xffd21f, emissive: 0x3a2a00 });
    for (const side of [-1, 1]) {
      const g = new THREE.Group();
      const x = side * (FIELD.endLine + 0.4);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 3.33, 8), mat);
      base.position.set(x + side * 1.2, 1.66, 0);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.3, 8), mat);
      neck.rotation.z = Math.PI / 2;
      neck.position.set(x + side * 0.6, 3.33, 0);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 6.17, 8), mat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(x, 3.33, 0);
      g.add(base, neck, bar);
      for (const s of [-1, 1]) {
        const up = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 11.7, 6), mat);
        up.position.set(x, 3.33 + 5.85, s * 3.085);
        g.add(up);
      }
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.2, 10), new THREE.MeshLambertMaterial({ color: 0x1f62ff }));
      pad.position.set(x + side * 1.2, 1.1, 0);
      g.add(pad);
      this.group.add(g);
    }
  }

  private buildScoreboards() {
    const frame = new THREE.MeshLambertMaterial({ color: 0x111318 });
    const screen = new THREE.MeshBasicMaterial({ map: this.boardTex });
    for (const side of [-1, 1]) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(2, 20, 40), frame);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(38, 19), screen);
      face.position.x = -side * 1.02;
      face.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(1.5, 20, 1.5), frame);
      leg.position.y = -18;
      g.add(body, face, leg);
      g.position.set(side * 100, 44, 0);
      this.group.add(g);
    }
  }

  setTeams(home: Team, away: Team) {
    this.home = home;
    const aniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    const old = this.fieldMat.map;
    this.fieldMat.map = createFieldTexture(home, away, this.quality.fieldTex, aniso);
    this.fieldMat.needsUpdate = true;
    old?.dispose();
    // crowd mostly in home colors
    if (this.crowd) {
      const palette = [home.primary, home.primary, home.secondary, home.primary, away.primary, '#e8e8e8', '#202020', home.secondary, '#3a3f48'];
      this.crowdColors = palette.map((c) => new THREE.Color(c));
      const col = new THREE.Color();
      for (let i = 0; i < this.crowd.count; i++) {
        col.copy(this.crowdColors[Math.floor(Math.random() * this.crowdColors.length)]);
        col.offsetHSL(0, 0, (Math.random() - 0.5) * 0.12);
        this.crowd.setColorAt(i, col);
      }
      if (this.crowd.instanceColor) this.crowd.instanceColor.needsUpdate = true;
    }
    this.group.traverse((o) => {
      if (o.name === 'ribbon') ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).color.set(home.primary);
    });
  }

  setMarkers(losX: number | null, fdX: number | null) {
    this.losLine.visible = losX !== null;
    this.fdLine.visible = fdX !== null;
    if (losX !== null) this.losLine.position.x = losX;
    if (fdX !== null) this.fdLine.position.x = fdX;
  }

  updateScoreboard(d: ScoreboardData) {
    const c = this.boardCanvas, ctx = c.getContext('2d')!;
    ctx.fillStyle = '#05070b'; ctx.fillRect(0, 0, c.width, c.height);
    const g = ctx.createLinearGradient(0, 0, 0, c.height);
    g.addColorStop(0, 'rgba(47,125,255,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
    const col = (team: Team, score: number, x: number) => {
      drawLogo(ctx, team, x, 150, 150);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      ctx.font = '800 54px "Barlow Condensed", sans-serif';
      ctx.fillText(team.abbr, x, 270);
      ctx.font = '800 150px "Barlow Condensed", sans-serif';
      ctx.fillText(String(score), x, 420);
    };
    col(d.away, d.awayScore, 200);
    col(d.home, d.homeScore, 824);
    ctx.fillStyle = '#2f7dff'; ctx.font = '700 46px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(d.quarter, 512, 120);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 110px "Barlow Condensed", sans-serif';
    ctx.fillText(d.clock, 512, 240);
    ctx.fillStyle = '#c9d2e0'; ctx.font = '600 44px "Barlow Condensed", sans-serif';
    ctx.fillText(d.down, 512, 320);
    if (d.message) {
      ctx.fillStyle = '#ffd400'; ctx.font = 'italic 800 64px "Barlow Condensed", sans-serif';
      ctx.fillText(d.message, 512, 440);
    } else {
      ctx.fillStyle = '#5a6475'; ctx.font = 'italic 700 36px "Barlow Condensed", sans-serif';
      ctx.fillText('NFL LEGACY', 512, 440);
    }
    this.boardTex.needsUpdate = true;
  }

  setHype(target: number) { this.hypeTarget = target; }

  celebrate(color: string) {
    this.hype = 1.4;
    this.hypeTarget = 0.35;
    if (this.fireworks.length > 6) return;
    for (let k = 0; k < 4; k++) {
      const n = 90;
      const pos = new Float32Array(n * 3), vel = new Float32Array(n * 3);
      const cx = (Math.random() - 0.5) * 120, cz = (Math.random() < 0.5 ? -1 : 1) * (55 + Math.random() * 10), cy = 40 + Math.random() * 15;
      for (let i = 0; i < n; i++) {
        pos[i * 3] = cx; pos[i * 3 + 1] = cy; pos[i * 3 + 2] = cz;
        const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), sp = 9 + Math.random() * 6;
        vel[i * 3] = Math.sin(ph) * Math.cos(th) * sp; vel[i * 3 + 1] = Math.cos(ph) * sp; vel[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * sp;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({ color: k % 2 ? color : '#ffffff', size: 1.1, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
      const pts = new THREE.Points(geo, mat);
      this.group.add(pts);
      this.fireworks.push({ pts, vel, life: 2.2 + k * 0.25 });
    }
  }

  update(dt: number, time: number) {
    this.hype += (this.hypeTarget - this.hype) * Math.min(1, dt * 0.8);
    this.crowdUniforms.uTime.value = time;
    this.crowdUniforms.uHype.value = this.hype;
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const f = this.fireworks[i];
      f.life -= dt;
      const attr = f.pts.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let j = 0; j < arr.length; j += 3) {
        f.vel[j + 1] -= 6 * dt;
        arr[j] += f.vel[j] * dt; arr[j + 1] += f.vel[j + 1] * dt; arr[j + 2] += f.vel[j + 2] * dt;
        f.vel[j] *= 0.98; f.vel[j + 2] *= 0.98;
      }
      attr.needsUpdate = true;
      (f.pts.material as THREE.PointsMaterial).opacity = Math.max(0, Math.min(1, f.life));
      if (f.life <= 0) {
        this.group.remove(f.pts);
        f.pts.geometry.dispose();
        (f.pts.material as THREE.Material).dispose();
        this.fireworks.splice(i, 1);
      }
    }
  }

  get homeTeam() { return this.home; }
}

function radialTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.2, 'rgba(220,235,255,0.55)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function blobShadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(0,0,0,0.55)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
