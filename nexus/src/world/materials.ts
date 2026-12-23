import * as THREE from 'three';
export const uni = { uTime: { value: 0 }, uWet: { value: 0.15 }, uBlackout: { value: 0 } };
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm2(vec2 p){return vn(p)*.5+vn(p*2.03)*.25+vn(p*4.01)*.125+vn(p*8.1)*.0625;}`;
/** aDat = (estilo, semilla, fracción iluminada, brillo) · estilos: 0 vidrio, 1 retícula, 2 bandas, 3 liso, 4 neón, 5 ático */
export function facadeMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .1 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aDat;flat varying vec4 vDat;varying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDat=aDat;vW=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nflat varying vec4 vDat;varying vec2 vW;uniform float uTime,uWet,uBlackout;float gGlass,gRough;vec3 gEm;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      gGlass=0.;gRough=.78;gEm=vec3(0.);float st=floor(vDat.x+.5);
      if(st<2.5||st>4.5){
        vec2 cs=st<.5?vec2(1.5,3.6):st<1.5?vec2(3.,3.4):vec2(6.,3.6);vec2 g=vW/cs;vec2 id=floor(g),f=fract(g),w=max(fwidth(g),1e-4);
        vec2 b=st<.5?vec2(.05,.085):st<1.5?vec2(.2,.2):vec2(.012,.24);
        vec2 e=smoothstep(b-w,b+w,f)*(1.-smoothstep(1.-b-w,1.-b+w,f));float far=smoothstep(.35,.9,max(w.x,w.y));float win=mix(e.x*e.y,(1.-2.*b.x)*(1.-2.*b.y),far);
        float r=h21(id+vDat.y*17.3),r2=h21(id*1.7+vDat.y*3.1+4.);float fl=h21(vec2(id.y,vDat.y));
        float lit=step(1.-vDat.z*(.45+fl*1.1),r)*(1.-uBlackout*step(.12,r2));lit=mix(lit,vDat.z*.8,far);
        vec3 warm=mix(vec3(1.,.72,.42),vec3(.55,.80,1.),step(.62,r2));float blind=mix(.35,1.,smoothstep(r2*.9,r2*.9+.05,f.y));float cur=.55+.45*vn(f*vec2(7.,3.)+id*9.);
        gEm=warm*lit*win*blind*cur*vDat.w*1.35;
        vec3 wall=diffuseColor.rgb*(.82+.3*fbm2(vW*vec2(.35,.12)+vDat.y));wall*=.75+.25*smoothstep(0.,14.,vW.y);
        vec3 glass=mix(vec3(.025,.035,.055),diffuseColor.rgb*.32,.5)*(.7+.6*r);diffuseColor.rgb=mix(wall,glass,win);gGlass=win;gRough=mix(.72,.10+.10*r2,win);
      }else if(st<3.5){vec2 tl=vW/vec2(1.6,.8);tl.x+=.5*mod(floor(tl.y),2.);vec2 tf=abs(fract(tl)-.5),tw=max(fwidth(tl),1e-4);float jn=max(smoothstep(.485-tw.x,.5,tf.x),smoothstep(.47-tw.y,.5,tf.y))*(1.-smoothstep(.15,.5,max(tw.x,tw.y)));diffuseColor.rgb*=(.86+.22*h21(floor(tl)+3.))*(1.-.42*jn);diffuseColor.rgb*=.75+.45*fbm2(vW*.6+vDat.y*9.);gRough=.82-uWet*.35;}
      else{float pul=.78+.22*sin(uTime*1.4+vDat.y*20.);gEm=diffuseColor.rgb*vDat.w*pul*(1.-uBlackout*.6);diffuseColor.rgb*=.1;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(.05,.85,gGlass);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=gEm;');
  }; return m;
}
/** calzada única: el sombreador dibuja carriles, pasos de cebra, grietas y charcos */
export function roadMaterial(pitch: number, road: number) {
  const m = new THREE.MeshStandardMaterial({ color: 0x24262c, roughness: .85, metalness: 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp;uniform float uWet,uTime;float gR;vec3 gE;${NOISE}\nfloat ln(float d,float w){float a=fwidth(d);return 1.-smoothstep(w-a,w+a,abs(d));}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p=vWp.xz;vec2 q=mod(p+${(pitch / 2).toFixed(1)},${pitch.toFixed(1)});q=min(q,${pitch.toFixed(1)}-q);vec2 sd=mod(p,${pitch.toFixed(1)})-${(pitch / 2).toFixed(1)};float R=${(road / 2).toFixed(1)};
      float n=fbm2(p*1.7),n2=vn(p*14.);diffuseColor.rgb*=.75+.5*n+.18*n2;float cr=smoothstep(.035,.0,abs(fbm2(p*.45)-.47))*step(.5,vn(p*.12));diffuseColor.rgb*=1.-cr*.5;
      bvec2 on=lessThan(abs(sd),vec2(R));float mk=0.;float inter=float(on.x&&on.y);float wear=.55+.45*vn(p*3.);
      if(on.x&&!on.y){float a=abs(sd.y)-R;mk=max(ln(abs(sd.x)-.14,.06),ln(abs(sd.x)-R*.5,.07)*step(.5,fract(p.y/6.)));float z=step(1.,a)*step(a,4.2);mk=mix(mk,smoothstep(.45,.5,abs(fract(sd.x/1.3)-.5)*2.),z);}
      if(on.y&&!on.x){float a=abs(sd.x)-R;mk=max(ln(abs(sd.y)-.14,.06),ln(abs(sd.y)-R*.5,.07)*step(.5,fract(p.x/6.)));float z=step(1.,a)*step(a,4.2);mk=mix(mk,smoothstep(.45,.5,abs(fract(sd.y/1.3)-.5)*2.),z);}
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.64,.62),mk*wear*.8);
      float pud=smoothstep(.62-uWet*.34,.70-uWet*.30,fbm2(p*.11+3.)*1.25);float wet=clamp(uWet*.75+pud*step(.05,uWet),0.,1.);diffuseColor.rgb*=1.-wet*.45;gR=mix(.88-.1*n2,mix(.34,.045,pud),wet);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;');
  }; return m;
}
export function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...uni, uStorm: { value: 0 }, uFlash: { value: 0 }, uSun: { value: new THREE.Vector3(-.75, .16, -.5).normalize() }, uVoid: { value: 0 } },
    vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 vD;uniform float uTime,uStorm,uFlash,uVoid;uniform vec3 uSun;${NOISE}
    void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 zen=mix(vec3(.018,.030,.085),vec3(.010,.014,.030),uStorm),mid=mix(vec3(.16,.10,.27),vec3(.045,.055,.095),uStorm),hor=mix(vec3(.95,.38,.18),vec3(.16,.17,.24),uStorm);
    float s=max(dot(d,uSun),0.);hor=mix(vec3(.30,.18,.36)*(1.-uStorm*.5),hor,smoothstep(-.6,1.,dot(normalize(d.xz+1e-4),normalize(uSun.xz))));
    vec3 c=mix(hor,mid,smoothstep(0.,.26,y));c=mix(c,zen,smoothstep(.16,.75,y));c+=vec3(1.,.55,.25)*(pow(s,8.)*.28+pow(s,350.)*7.)*(1.-uStorm);
    vec2 u=d.xz/(d.y+.16);float cl=fbm2(u*1.5+uTime*.012+fbm2(u*2.2-uTime*.008)*1.2);float m=smoothstep(.40-uStorm*.24,.75-uStorm*.12,cl)*smoothstep(.02,.16,d.y);vec3 cc=mix(vec3(.10,.075,.15),vec3(1.,.48,.30),smoothstep(.55,.35,cl)*pow(s*.5+.5,3.))*(1.-uStorm*.65)+vec3(.55,.65,1.)*uFlash*smoothstep(.3,.7,cl);c=mix(c,cc,m*.85);
    vec2 g=d.xz/(1.+d.y)*190.;vec2 id=floor(g);float st=step(.985,h21(id))*smoothstep(.42,.05,length(fract(g)-.5));c+=st*(1.-m)*smoothstep(.12,.5,y)*(.5+.5*sin(uTime*2.+h21(id)*40.))*(.9+uVoid);
    c=mix(c,vec3(.16,.03,.32)*(.4+cl)+st,uVoid*.55*smoothstep(.0,.5,y));c+=uFlash*vec3(.10,.13,.22);gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
  });
}
/** Grieta dimensional en el cielo */
export function riftMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.NormalBlending, uniforms: { ...uni, uOpen: { value: 1 }, uHue: { value: 0 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vUv;uniform float uTime,uOpen,uHue;${NOISE}
    void main(){vec2 p=vUv;float j=(fbm2(vec2(p.y*2.6,1.))-.47)*1.1+(vn(vec2(p.y*17.,4.))-.5)*.10+(vn(vec2(p.y*46.,8.))-.5)*.035;float w=(.20*pow(max(1.-p.y*p.y,0.),1.3)*(.55+.9*vn(vec2(p.y*6.,9.)))+.004)*uOpen;float dx=abs(p.x-j);float ed=dx-w;
    float ins=smoothstep(.006,-.006,ed);vec2 q=vec2(p.x-j,p.y);float sw=fbm2(q*4.+vec2(uTime*.05,-uTime*.09)+fbm2(q*7.-uTime*.06)*1.6);vec3 deep=mix(vec3(.012,.0,.05),vec3(.32,.06,.62),smoothstep(.28,.72,sw));deep=mix(deep,vec3(.05,.55,.85),smoothstep(.55,.85,fbm2(q*6.+uTime*.07))*.8);
    float stt=step(.988,h21(floor(q*170.)));deep+=stt*vec3(1.);float glow=exp(-max(ed,0.)*22.)*uOpen;float fil=exp(-max(ed,0.)*120.);float br=0.;for(int i=0;i<4;i++){float fi=float(i);float y0=-.6+fi*.38+.1*sin(fi*7.);float sgn=mod(fi,2.)*2.-1.;float xx=(p.x-j)*sgn;float yy=p.y-y0-xx*(.25+.2*sin(fi*3.))-(vn(vec2(xx*24.,fi*5.))-.5)*.10;br+=exp(-abs(yy)*150.)*smoothstep(.42,.0,xx)*step(0.,xx);}br*=uOpen;
    vec3 rim=mix(vec3(.78,.42,1.),vec3(.35,.9,1.),vn(vec2(p.y*5.,uTime*.4)));vec3 c=deep*ins+rim*(glow*.75+fil*2.6*(1.-ins)+br*1.8);float a=clamp(ins+glow*.65+fil+br,0.,1.)*smoothstep(1.,.86,abs(p.y))*smoothstep(1.,.7,abs(p.x));gl_FragColor=vec4(c*1.5,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
  });
}
