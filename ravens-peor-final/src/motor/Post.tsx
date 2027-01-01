// Posproceso propio: resplandor, desenfoque por profundidad, barrido direccional, aberración, ACES, viñeta y grano.
import {useEffect, useMemo} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import * as THREE from 'three';

export type Look = {bloom: number; dof: number; foco: number; rango: number; dir: [number, number]; rad: number; ca: number; exp: number; flash: [number, number, number, number]; negro: number; sat: number; vin: number; tinte: [number, number, number]};
export const LOOK: Look = {bloom: 0.9, dof: 0, foco: 10, rango: 6, dir: [0, 0], rad: 0, ca: 0.0012, exp: 1, flash: [1, 1, 1, 0], negro: 0, sat: 1.06, vin: 0.5, tinte: [1, 1, 1]};
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const paso = (fs: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + fs, uniforms: u, depthTest: false, depthWrite: false});
const B = (n = 1) => ({value: null as unknown as THREE.Texture, n});

const crear = (w: number, h: number) => {
  const rt = (a: number, b: number, s = 0) => new THREE.WebGLRenderTarget(a, b, {type: THREE.HalfFloatType, samples: s, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: s > 0});
  const main = rt(w, h, 4); main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
  const w4 = w >> 2, h4 = h >> 2, w16 = w >> 4, h16 = h >> 4;
  const a = rt(w4, h4), b = rt(w4, h4), c = rt(w16, h16), d = rt(w16, h16);
  const brillo = paso(`uniform sampler2D t;uniform vec2 px;void main(){vec3 s=vec3(0.);for(int i=0;i<2;i++)for(int j=0;j<2;j++)s+=min(texture2D(t,vUv+(vec2(float(i),float(j))-.5)*px*2.).rgb,vec3(14.));s*=.25;float l=max(s.r,max(s.g,s.b));gl_FragColor=vec4(s*smoothstep(.75,1.8,l),1.);}`, {t: B(), px: {value: new THREE.Vector2(1 / w, 1 / h)}});
  const gauss = paso(`uniform sampler2D t;uniform vec2 d;void main(){vec3 s=texture2D(t,vUv).rgb*.227;s+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;s+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.0703;gl_FragColor=vec4(s,1.);}`, {t: B(), d: {value: new THREE.Vector2()}});
  const fin = paso(`
    uniform sampler2D t,z,b1,b2;uniform vec2 px,dir;uniform float bloom,dof,foco,rango,rad,ca,ex,negro,sat,vin,near,far,sem;uniform vec4 flash;uniform vec3 tinte;
    float prof(vec2 u){float q=texture2D(z,u).r;return near*far/(far-q*(far-near));}
    float coc(float d){return clamp((abs(d-foco)-rango)/(rango+foco*.35),0.,1.)*dof;}
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+sem)*43758.5453);}
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){
      vec2 c=vUv-.5; vec3 s;
      if(dot(dir,dir)>1e-6||rad>.001){ s=vec3(0.); float j=h(gl_FragCoord.xy)/14.; for(int i=0;i<14;i++){float k=float(i)/14.+j-.5; s+=min(texture2D(t,vUv+dir*k-c*rad*(k+.5)).rgb,vec3(9.));} s/=14.; }
      else if(dof>.01){
        float d0=prof(vUv),r0=coc(d0); s=texture2D(t,vUv).rgb; float w=1.; float R=dof*17.;
        float a0=h(gl_FragCoord.xy)*.9;
        for(int i=0;i<18;i++){ float q=sqrt((float(i)+.5)/18.),a=float(i)*2.39996+a0; vec2 u=vUv+vec2(cos(a),sin(a))*q*R*px; float d1=prof(u),r1=coc(d1); float m=d1<d0-.15?r1:min(r1,r0+.0)+step(d0-.15,d1)*r0; m=clamp(m,0.,1.); float k=smoothstep(q*.95-.12,q*.95+.02,m); s+=min(texture2D(t,u).rgb,vec3(9.))*k; w+=k; }
        s/=w;
      } else { s=texture2D(t,vUv).rgb; if(ca>0.){ s.r=texture2D(t,vUv+c*ca*2.).r; s.b=texture2D(t,vUv-c*ca*2.).b; } }
      s+=texture2D(b1,vUv).rgb*bloom*.45+texture2D(b2,vUv).rgb*bloom*.6;
      s*=ex*tinte; float l=dot(s,vec3(.2126,.7152,.0722)); s=max(vec3(0.),mix(vec3(l),s,sat));
      s*=1.-vin*smoothstep(.25,.95,length(c*vec2(.95,1.)))*1.1;
      s=aces(s*.82); s=mix(s,flash.rgb,flash.a); s=pow(s,vec3(1./2.2));
      s+=(h(gl_FragCoord.xy*.5+3.)-.5)*.035*(1.-.6*s.g); s*=1.-negro;
      gl_FragColor=vec4(s,1.);
    }`, {t: B(), z: B(), b1: B(), b2: B(), px: {value: new THREE.Vector2(1 / w, 1 / h)}, dir: {value: new THREE.Vector2()}, bloom: {value: 1}, dof: {value: 0}, foco: {value: 1}, rango: {value: 1}, rad: {value: 0}, ca: {value: 0}, ex: {value: 1}, negro: {value: 0}, sat: {value: 1}, vin: {value: 0.5}, near: {value: 0.1}, far: {value: 1}, sem: {value: 0}, flash: {value: new THREE.Vector4()}, tinte: {value: new THREE.Vector3(1, 1, 1)}});
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), esc = new THREE.Scene(); quad.frustumCulled = false; esc.add(quad);
  return {main, a, b, c, d, brillo, gauss, fin, quad, esc, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), w4, h4, w16, h16};
};
export const Post: React.FC<{look: Partial<Look>; t: number}> = ({look, t}) => {
  const {gl, scene, camera} = useThree(); const v = useMemo(() => gl.getDrawingBufferSize(new THREE.Vector2()), [gl]); const P = useMemo(() => crear(v.x, v.y), [v]);
  useEffect(() => { gl.toneMapping = THREE.NoToneMapping; }, [gl]);
  useFrame(() => {
    const L = {...LOOK, ...look}, c = camera as THREE.PerspectiveCamera, dibuja = (m: THREE.ShaderMaterial, a: THREE.WebGLRenderTarget | null) => { P.quad.material = m; gl.setRenderTarget(a); gl.render(P.esc, P.cam); };
    gl.setRenderTarget(P.main); gl.clear(); gl.render(scene, camera);
    P.brillo.uniforms.t.value = P.main.texture; dibuja(P.brillo, P.a);
    const g = P.gauss.uniforms, bl = (x: THREE.WebGLRenderTarget, y: THREE.WebGLRenderTarget, a: number, b: number) => { g.t.value = x.texture; g.d.value.set(a, b); dibuja(P.gauss, y); };
    bl(P.a, P.b, 1.2 / P.w4, 0); bl(P.b, P.a, 0, 1.2 / P.h4); bl(P.a, P.b, 2.4 / P.w4, 0); bl(P.b, P.a, 0, 2.4 / P.h4);
    bl(P.a, P.c, 0.5 / P.w16, 0); bl(P.c, P.d, 0, 1.2 / P.h16); bl(P.d, P.c, 2.6 / P.w16, 0); bl(P.c, P.d, 0, 2.6 / P.h16); bl(P.d, P.c, 5 / P.w16, 0); bl(P.c, P.d, 0, 5 / P.h16);
    const u = P.fin.uniforms; u.t.value = P.main.texture; u.z.value = P.main.depthTexture; u.b1.value = P.a.texture; u.b2.value = P.d.texture;
    u.dir.value.set(...L.dir); u.bloom.value = L.bloom; u.dof.value = L.dof; u.foco.value = L.foco; u.rango.value = L.rango; u.rad.value = L.rad; u.ca.value = L.ca; u.ex.value = L.exp; u.negro.value = L.negro; u.sat.value = L.sat; u.vin.value = L.vin; u.near.value = c.near; u.far.value = c.far; u.sem.value = (Math.floor(t * 30) * 0.137) % 7; u.flash.value.set(...L.flash); u.tinte.value.set(...L.tinte);
    dibuja(P.fin, null);
  }, 1);
  return null;
};
