import * as THREE from 'three';
import { QUALITY } from '../core/Renderer';
import { save } from '../core/Save';
/** Lluvia por GPU alrededor de la cámara, con intensidad continua */
export class Weather {
  mesh: THREE.LineSegments; k = 0; target = 0; private m: THREE.ShaderMaterial;
  constructor(scene: THREE.Scene) { const n = QUALITY[save.settings.quality].rain, p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random() * 60, y = Math.random() * 40, z = Math.random() * 60; p.set([x, y, z, x, y, z], i * 6); e.set([0, 1], i * 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1)); this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new THREE.Vector3() }, k: { value: 0 } }, vertexShader: 'attribute float e;uniform float t;uniform vec3 c;varying float a;void main(){vec3 p=position;p.y-=t*34.;p.x-=t*3.;vec3 o=c-vec3(30.,14.,30.);p=mod(p-o,vec3(60.,40.,60.))+o;p.y+=e*.95;p.x+=e*.085;a=e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float k;varying float a;void main(){gl_FragColor=vec4(.68,.78,.95,(1.-a*.7)*.34*k);}' }); this.mesh = new THREE.LineSegments(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; scene.add(this.mesh); }
  update(dt: number, cam: THREE.Vector3) { this.k += (this.target - this.k) * Math.min(1, dt * .9); this.mesh.visible = this.k > .02; this.m.uniforms.t.value = (this.m.uniforms.t.value + dt) % 1200; this.m.uniforms.c.value.copy(cam); this.m.uniforms.k.value = this.k; }
}
