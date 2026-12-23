import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { QUALITY } from './Renderer';
import { save } from './Save';
const FILES = ['helion', 'tempest', 'coloso', 'eco_soldado', 'eco_vigia', 'eco_bruto', 'custodio'];
export class Assets {
  models: Record<string, THREE.Group> = {}; clips = new Map<string, THREE.AnimationClip>();
  async load(progress: (p: number, label: string) => void) {
    const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); let n = 0; const total = FILES.length + 1; const base = import.meta.env.BASE_URL + 'assets/characters/';
    const tick = (l: string) => progress(++n / total, l);
    await Promise.all([L.loadAsync(base + 'animations.glb').then(g => { g.animations.forEach(c => this.clips.set(c.name, c)); tick('Coreografías'); }),
      ...FILES.map(f => L.loadAsync(base + f + '.glb').then(g => { this.prepare(g.scene); this.models[f] = g.scene; tick(f.replace('_', ' ')); }))]);
  }
  private prepare(s: THREE.Group) {
    const max = QUALITY[save.settings.quality].tex, seen = new Set<THREE.Texture>();
    s.traverse(o => {
      const m = o as THREE.Mesh; if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; let mat = m.material as THREE.MeshPhysicalMaterial;
      if (save.settings.quality !== 'alto' && mat.isMeshPhysicalMaterial) { mat.clearcoat = 0; }
      for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap'] as const) { const t = mat[k]; if (!t || seen.has(t)) continue; seen.add(t); t.anisotropy = 4; const im = t.image as any; if (im.width > max) { const c = document.createElement('canvas'); c.width = c.height = max; c.getContext('2d')!.drawImage(im, 0, 0, max, max); im.close?.(); t.source = new THREE.Source(c); t.needsUpdate = true; } }
      mat.envMapIntensity = 1.1;
    });
  }
}
