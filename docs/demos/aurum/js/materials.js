// Metal finishes as shaders. Grooves are computed, not painted, so they stay sharp in the macro and
// turn into the right amount of roughness when they get smaller than a pixel.
import * as THREE from 'three';

export const METALS = {
  yellow: { name: 'Yellow gold', color: [1.0, 0.735, 0.335] },
  red: { name: 'Red gold', color: [1.0, 0.60, 0.42] },
  steel: { name: 'Steel', color: [0.77, 0.775, 0.785] },
};
export const DIALS = {
  silver: { name: 'Silver', color: [0.90, 0.885, 0.845], ink: '#16202b', blued: true },
  salmon: { name: 'Salmon', color: [0.96, 0.60, 0.43], ink: '#1d1a1c', blued: true },
  blue: { name: 'Midnight', color: [0.022, 0.052, 0.145], ink: '#f0efe6', blued: false },
};

export const shared = {
  uAoMap: { value: null }, uAoM: { value: new THREE.Matrix4() }, uAoK: { value: 1 },
  uHands: { value: new THREE.Vector4() }, uHandK: { value: 1 }, uTaps: { value: 1 },
};

const LIB = /* glsl */`
uniform mat3 normalMatrix; uniform float uCrown; uniform sampler2D uAoMap; uniform float uAoK; uniform vec4 uHands; uniform float uHandK;
varying vec3 vObj; varying vec3 vObjN; varying vec3 vMov;
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
// One octave of brushing: c runs across the grooves, s along them. Fades out before it can alias.
float groove(float c, float s, float F){ float w=fwidth(c*F); return (n2(vec2(c*F, s*F*.012))-.5)*(1.-smoothstep(.35,1.1,w)); }
float brush(float c, float s, float F){ return groove(c,s,F)+.8*groove(c+3.7,s,F*2.7)+.6*groove(c+9.1,s,F*6.5); }
float lin(vec2 p, vec2 a, vec2 b){ vec2 d=b-a; float t=clamp(dot(p-a,d)/dot(d,d),0.,1.); return length(p-a-d*t); }
vec2 rot(vec2 p, float a){ float c=cos(a),s=sin(a); return vec2(c*p.x-s*p.y,s*p.x+c*p.y); }
`;

const FINISH = {
  pol: `t = vec3(p.xy*uCrown, 0.);`,
  circ: `
    float r=length(p.xy); vec3 er=vec3(p.xy/max(r,1e-4),0.); float a=atan(p.x,-p.y);
    if(abs(n.z)>.6){ d=er; t=er*brush(r,a*r*.12,70.)*.09; } else { d=vec3(0.,0.,1.); t=d*brush(p.z,a*1.9,70.)*.10; }
    ani=.72; ro=.27;`,
  liny: `d=vec3(1.,0.,0.); t=d*brush(p.x,p.y,70.)*.10; ani=.72; ro=.27;`,
  linz: `vec3 g=normalize(cross(n,vec3(1.,0.,0.))+1e-5); d=cross(g,n); t=d*brush(dot(p,vec3(0.,.35,1.)),p.y,80.)*.08; ani=.65; ro=.27;`,
  snail: `
    float r=length(p.xy), a=atan(p.y,p.x); vec2 er=p.xy/max(r,1e-4), et=vec2(-er.y,er.x);
    float k=a*6.+r*22.; float sw=sin(k);
    d=normalize(vec3(et+er*.55,0.)); t=d*(brush(a*r+r*1.6,r,60.)*.08)+vec3(et,0.)*sw*.05; ani=.78; ro=.24;`,
  geneva: `
    vec2 dv=normalize(vec2(.82,.57)), pv=vec2(-dv.y,dv.x); float s=dot(p.xy,dv)*4.6+.2, q=dot(p.xy,pv);
    float u=fract(s)-.5; float arc=q+u*u*.09;
    t=vec3(dv,0.)*(-u*.34)+vec3(pv,0.)*brush(arc,s,60.)*.07; d=vec3(pv,0.); ani=.62; ro=.25;
    float w=fwidth(s); oc*=1.-.28*(1.-smoothstep(0.,.05+w,.5-abs(u)));`,
  perlage: `
    vec2 g=p.xy/.118; float best=-1e9; vec2 c=vec2(0.);
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 id=floor(g)+vec2(float(i),float(j)); vec2 o=id+.5+vec2(mod(id.y,2.)*.5-.25,0.); float ord=id.y*100.+id.x; if(length(g-o)<.80&&ord>best){ best=ord; c=g-o; } }
    float r=length(c); vec2 er=c/max(r,1e-3); d=vec3(er,0.); t=vec3(er,0.)*(brush(r*.118,atan(c.y,c.x)*.1,110.)*.10+(r-.4)*.16); ani=.6; ro=.27;
    oc*=1.-.22*smoothstep(.66,.8,r);`,
  frost: `vec2 q=p.xy*210.; float w=max(fwidth(q.x),fwidth(q.y)); float f=1.-smoothstep(.4,1.2,w); t=vec3(n2(q)-.5,n2(q+19.)-.5,0.)*.34*f; ro=mix(.46,.36,f);`,
  // Dial: engine-turned centre, sunburst field, circular minute ring, concentric small seconds.
  dial: `
    float r=length(p.xy), a=atan(p.x,p.y); vec2 er=p.xy/max(r,1e-4), et=vec2(er.y,-er.x);
    vec2 sc=p.xy-vec2(0.,-.8); float sr=length(sc);
    if(sr<.42){ vec2 e=sc/max(sr,1e-4); d=vec3(e,0.); float F=150.; float w=fwidth(sr*F/6.283); float f=1.-smoothstep(.2,.6,w); t=vec3(e,0.)*(sin(sr*F)*.16*f); ani=.8; ro=mix(.3,.2,f); }
    else if(r<.965){
      float N=54., L=log(max(r,.02)); float u=a/6.28318*N+L*N/6.28318*1.15, v=a/6.28318*N-L*N/6.28318*1.15;
      vec2 du=normalize(et+er*1.15), dv2=normalize(et-er*1.15);
      float w=min(fwidth(u),2.)+min(fwidth(v),2.); if(w>3.) w=.1; float f=1.-smoothstep(.45,1.3,w); f*=smoothstep(.10,.2,r);
      float su=clamp(sin(6.28318*u)*1.7,-1.,1.), sv=clamp(sin(6.28318*v)*1.7,-1.,1.);
      t=vec3(du*su+dv2*sv,0.)*.115*f; d=vec3(et,0.); ani=.35; ro=mix(.36,.2,f);
      float cut=max(abs(cos(3.14159*u)),abs(cos(3.14159*v))); oc*=1.-.30*f*smoothstep(.93,1.,cut);
    }
    else if(r<1.415){ d=vec3(et,0.); t=d*brush(a*1.25,r*.5,42.)*.085; ani=.86; ro=.25; }
    else { d=vec3(er,0.); t=d*brush(r,a*r,90.)*.06; ani=.6; ro=.33; }
    vec2 cq=vec2(max(abs(p.x)-.27,0.),p.y-.585); float cd=length(cq)-.098;
    if(cd<0.&&sr>.42){ d=vec3(0.,1.,0.); t=d*brush(p.y,p.x,60.)*.05; ani=.6; ro=.30; oc=1.; }
    float cw=fwidth(cd)+1e-4; oc*=1.-.45*(1.-smoothstep(.002,.006+cw,abs(cd)));
    float px=fwidth(r)+1e-4, sp=fwidth(sr)+1e-4;
    float line=min(abs(r-.965),abs(r-1.415)); if(sr<.42) line=1.; line=min(line,abs(sr-.42)); oc*=1.-.5*(1.-smoothstep(.002,.006+px,line));
    // soft occlusion: rehaut, markers, hands
    oc*=mix(.42,1.,smoothstep(1.64,1.40,r));
    float ma=6.28318/12., am=mod(a+ma*.5,ma)-ma*.5; vec2 mp=vec2(sin(am),cos(am))*r; float md=lin(mp,vec2(.012,1.06),vec2(.012,1.36)); if(sr>.45) oc*=mix(.45,1.,smoothstep(.02,.115,md));
    vec2 off=vec2(.035,-.05);
    vec2 H=vec2(sin(uHands.x),cos(uHands.x)), M=vec2(sin(uHands.y),cos(uHands.y)), S=vec2(sin(uHands.z),cos(uHands.z));
    float hh=lin(p.xy-off*.9,-H*.2,H*.86), hm=lin(p.xy-off*1.4,-M*.24,M*1.3), hs=lin(sc-off*.4,-S*.12,S*.3);
    float shade=mix(.5,1.,smoothstep(.0,.13,hh-.02))*mix(.58,1.,smoothstep(.0,.13,hm-.012))*(sr<.42?mix(.6,1.,smoothstep(.0,.045,hs)):1.);
    oc*=mix(1.,shade,uHandK);`,
  leather: `
    vec2 q=vec2(p.x,p.y)*38.; q+=.6*vec2(n2(q*.6),n2(q*.6+7.)); vec2 id=floor(q); float d1=9.,d2=9.;
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 o=id+vec2(float(i),float(j)); vec2 c=o+.2+.6*vec2(h2(o),h2(o+31.)); float l=length(q-c); if(l<d1){d2=d1;d1=l;} else if(l<d2) d2=l; }
    float e=smoothstep(.0,.28,d2-d1); vec2 gr=vec2(dFdx(e),dFdy(e)); float w=fwidth(q.y);
    vec3 dx=dFdx(vObj),dy=dFdy(vObj); vec3 g3=dx*gr.x/max(dot(dx,dx),1e-9)+dy*gr.y/max(dot(dy,dy),1e-9); t=clamp(g3*.0035,vec3(-.5),vec3(.5))*(1.-smoothstep(.3,1.,w));
    float mott=n2(p.xy*3.1)*.6+n2(p.xy*9.)*.4; col*=mix(.78,1.10,mott)*mix(.80,1.,e); ro=mix(.62,.50,e);
    float edge=abs(p.x); oc*=mix(.35,1.,smoothstep(1.98,2.3,abs(p.y)));`,
};

const aniIBL = THREE.ShaderChunk.envmap_physical_pars_fragment.replace(
  'return getIBLRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );',
  // Several taps fanned across the grooves: this is what gives a brushed face its long, soft streak.
  `vec3 tt = normalize( cross( bitangent, normal ) ); vec3 acc = vec3( 0.0 ); float ws = 0.0;
   for ( int i = - TAPS; i <= TAPS; i ++ ) { float x = float( i ) / float( TAPS ); float g = exp( - 2.2 * x * x ); acc += g * getIBLRadiance( viewDir, normalize( normal + tt * x * 0.62 * anisotropy ), roughness ); ws += g; }
   return acc / ws;`);

let TAPS = 4;
export const setTaps = (n) => { TAPS = n; };

export function finish(kind, { color = [1, 1, 1], rough = 0.12, metal = 1, crown = 0, ao = 0, env = 1, ...rest } = {}) {
  const ani = !['pol', 'frost', 'leather'].includes(kind);
  const m = new THREE.MeshPhysicalMaterial({ metalness: metal, roughness: rough, ...rest });
  m.color.setRGB(...color); if (ani) m.anisotropy = 0.5;
  m.defines = { ...m.defines, TAPS, ...(ani ? { USE_UV: '' } : {}) };
  m.userData.u = { uCrown: { value: crown }, uAo: { value: ao }, uEnv: { value: env } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj; varying vec3 vObjN; varying vec3 vMov; uniform mat4 uAoM;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vObj = position; vObjN = objectNormal; vec4 mv4 = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\n mv4 = instanceMatrix * mv4;\n#endif\n vMov = ( uAoM * modelMatrix * mv4 ).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + LIB + 'uniform float uAo; uniform float uEnv;')
      .replace('#include <envmap_physical_pars_fragment>', aniIBL)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 p = vObj, n = normalize( vObjN ), t = vec3( 0.0 ), d = vec3( 1.0, 0.0, 0.0 ); float ani = 0.0, ro = roughnessFactor, oc = 1.0; vec3 col = diffuseColor.rgb;
        ${FINISH[kind]}
        normal = normalize( normal - normalMatrix * t ); roughnessFactor = ${kind === 'pol' ? 'roughnessFactor' : 'ro'}; diffuseColor.rgb = col;
        if ( uAo != 0.0 ) { vec2 ao = texture2D( uAoMap, vMov.xy / 3.4 + 0.5 ).rg; oc *= mix( 1.0, uAo > 0.0 ? ao.r : ao.g, abs( uAo ) * uAoK ); }`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_ANISOTROPY
          vec3 dt = normalMatrix * d; dt = normalize( dt - normal * dot( dt, normal ) );
          material.anisotropy = ani; material.anisotropyT = dt; material.anisotropyB = cross( normal, dt );
          material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( ani ) );
        #endif`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectSpecular *= oc * uEnv; reflectedLight.indirectDiffuse *= oc * uEnv; reflectedLight.directSpecular *= oc; reflectedLight.directDiffuse *= oc;`);
  };
  m.customProgramCacheKey = () => `aurum-${kind}-${TAPS}`;
  return m;
}

// Sapphire without a transmission pass: black body plus added reflections, tinted violet-blue the way an anti-reflective coat is.
export function glass({ k = 0.20 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0, metalness: 0, roughness: 0.02, ior: 1.77, specularIntensity: 1, transparent: true, depthWrite: false });
  m.specularColor.setRGB(0.42 * k, 0.50 * k, 0.86 * k);
  m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; m.blendEquation = THREE.AddEquation;
  return m;
}
