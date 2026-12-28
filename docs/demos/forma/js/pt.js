// Path tracer. Used twice: offline to make every rendering on the site, and live to settle a still view.
import * as THREE from 'three';
import { common, develop } from './glsl.js';
import { pack } from './bvh.js';

const vert = /* glsl */`out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const frag = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
layout(location=0) out vec4 oRad; layout(location=1) out vec4 oAlb; layout(location=2) out vec4 oNrm;
in vec2 vUv;
uniform sampler2D nodeTex,triTex; uniform vec3 camPos,camX,camY,camZ; uniform vec2 tanF,shift,res; uniform float ortho; uniform uint frame; uniform vec3 sunDir,sunCol; uniform float sunSize,fog,clampL; uniform int maxB,nLamp; uniform vec4 lamps[10]; uniform float lampGain; uniform vec4 probe0,probe1,probeN; uniform float haze; uniform vec3 hazeCol; uniform int nPort; uniform vec3 pO[8],pU[8],pV[8];
${common}
uint rs; float rnd(){ rs=rs*747796405u+2891336453u; uint w=((rs>>((rs>>28u)+4u))^rs)*277803737u; w=(w>>22u)^w; return float(w)*2.3283064365386963e-10; }
vec4 N(int i){ return texelFetch(nodeTex,ivec2(i&2047,i>>11),0); } vec4 T(int i){ return texelFetch(triTex,ivec2(i&2047,i>>11),0); }
bool slab(vec3 lo,vec3 hi,vec3 o,vec3 id,float tm,out float tn){ vec3 a=(lo-o)*id,b=(hi-o)*id; vec3 q=min(a,b),w=max(a,b); tn=max(max(q.x,q.y),max(q.z,0.)); float tf=min(min(w.x,w.y),min(w.z,tm)); return tn<=tf; }
int stk[32];
float hT; int hI; vec2 hB;
void trace(vec3 o,vec3 d,float tm){ hT=tm; hI=-1; vec3 id=1./(d+vec3(equal(d,vec3(0)))*1e-9); int sp=0,n=0;
  for(int g=0;g<900;g++){ vec4 a=N(n*2),b=N(n*2+1); int c=int(b.w);
    if(c>0){ int s=int(a.w); for(int k=s;k<s+c;k++){ vec4 v=T(k*6); vec3 e1=T(k*6+1).xyz,e2=T(k*6+2).xyz,p=cross(d,e2); float det=dot(e1,p); if(abs(det)<1e-12) continue; float inv=1./det; vec3 q=o-v.xyz; float u=dot(q,p)*inv; if(u<0.||u>1.) continue; vec3 r=cross(q,e1); float w=dot(d,r)*inv; if(w<0.||u+w>1.) continue; float t=dot(e2,r)*inv; if(t>1e-4&&t<hT){ hT=t; hI=k; hB=vec2(u,w); } } if(sp==0) return; n=stk[--sp]; }
    else { int l=n+1,r=int(a.w); float tl,tr; bool L=slab(N(l*2).xyz,N(l*2+1).xyz,o,id,hT,tl),R=slab(N(r*2).xyz,N(r*2+1).xyz,o,id,hT,tr);
      if(L&&R){ if(tl<tr){ stk[sp++]=r; n=l; } else { stk[sp++]=l; n=r; } } else if(L) n=l; else if(R) n=r; else { if(sp==0) return; n=stk[--sp]; } } } }
vec3 shadow(vec3 o,vec3 d,float tm){ vec3 tr=vec3(1); vec3 id=1./(d+vec3(equal(d,vec3(0)))*1e-9); int sp=0,n=0;
  for(int g=0;g<900;g++){ vec4 a=N(n*2),b=N(n*2+1); int c=int(b.w);
    if(c>0){ int s=int(a.w); for(int k=s;k<s+c;k++){ vec4 v=T(k*6); int m=int(v.w); if(m==18) continue; vec3 e1=T(k*6+1).xyz,e2=T(k*6+2).xyz,p=cross(d,e2); float det=dot(e1,p); if(abs(det)<1e-12) continue; float inv=1./det; vec3 q=o-v.xyz; float u=dot(q,p)*inv; if(u<0.||u>1.) continue; vec3 r=cross(q,e1); float w=dot(d,r)*inv; if(w<0.||u+w>1.) continue; float t=dot(e2,r)*inv; if(t>1e-4&&t<tm){ if(m==6) tr*=.93; else if(m==7) tr*=vec3(.72,.88,.86); else if(m==27) tr*=.5; else return vec3(0); } } if(sp==0) return tr; n=stk[--sp]; }
    else { int l=n+1,r=int(a.w); float tl,tr2; bool L=slab(N(l*2).xyz,N(l*2+1).xyz,o,id,tm,tl),R=slab(N(r*2).xyz,N(r*2+1).xyz,o,id,tm,tr2);
      if(L&&R){ if(tl<tr2){ stk[sp++]=r; n=l; } else { stk[sp++]=l; n=r; } } else if(L) n=l; else if(R) n=r; else { if(sp==0) return tr; n=stk[--sp]; } } } return tr; }
void basis(vec3 n,out vec3 t,out vec3 b){ float s=n.z>=0.?1.:-1.,a=-1./(s+n.z),c=n.x*n.y*a; t=vec3(1.+s*n.x*n.x*a,s*c,-s*n.x); b=vec3(c,s+n.y*n.y*a,-n.y); }
vec3 cosine(vec3 n){ vec3 t,b; basis(n,t,b); float r=sqrt(rnd()),a=6.2831853*rnd(); return normalize(t*r*cos(a)+b*r*sin(a)+n*sqrt(max(0.,1.-r*r))); }
vec3 cone(vec3 d,float s){ vec3 t,b; basis(d,t,b); float r=s*sqrt(rnd()),a=6.2831853*rnd(); return normalize(d+t*r*cos(a)+b*r*sin(a)); }
// openings to the sky, sampled directly and weighed against chance hits
float portPdf(vec3 o,vec3 d){ float s=0.; for(int i=0;i<nPort;i++){ vec3 n=cross(pU[i],pV[i]); float A=length(n),c=dot(d,n)/A; if(abs(c)<1e-4) continue; float t=dot(pO[i]-o,n)/A/c; if(t<=0.) continue; vec3 q=o+d*t-pO[i]; float u=dot(q,pU[i])/dot(pU[i],pU[i]),v=dot(q,pV[i])/dot(pV[i],pV[i]); if(u<0.||v<0.||u>1.||v>1.) continue; s+=t*t/(A*abs(c)); } return s/float(max(nPort,1)); }
float sch(float f0,float c){ return f0+(1.-f0)*pow(clamp(1.-c,0.,1.),5.); }
void main(){
  ivec2 px=ivec2(gl_FragCoord.xy); rs=uint(px.x)*1973u+uint(px.y)*9277u+frame*26699u+1u; rnd(); rs^=frame*7919u; rnd();
  vec3 ro,rd; float cone0=2.*tanF.y/res.y,mask=0.,inside=0.; bool probe=probeN.x>0.;
  if(probe){ // light volume: each texel is one probe looking along one of six axes
    ivec3 n=ivec3(probeN.xyz); int col=px.x/n.x; ro=probe0.xyz+(vec3(px.x%n.x,px.y/n.z,px.y%n.z)+.5)*probe1.xyz;
    vec3 ax=col==0?vec3(1,0,0):col==1?vec3(-1,0,0):col==2?vec3(0,1,0):col==3?vec3(0,-1,0):col==4?vec3(0,0,1):vec3(0,0,-1); rd=cosine(ax);
  } else { vec2 q=((gl_FragCoord.xy+vec2(rnd(),rnd())*1.3-.15)/res*2.-1.+shift)*tanF; if(ortho>0.){ ro=camPos+camX*q.x+camY*q.y; rd=-camZ; } else { ro=camPos; rd=normalize(camX*q.x+camY*q.y-camZ); } }
  vec3 L=vec3(0),TT=vec3(1),A=vec3(1),Nn=vec3(0); float dist=0.,dep=0.; bool got=false,vis=true; int b=0; float pb=-1.; vec3 lp0=ro;
  for(int i=0;i<maxB+10;i++){
    trace(ro,rd,1e5);
    if(fog>0.&&i==0&&!probe){ float tm=min(hT,30.),t=tm*rnd(); vec3 q=ro+rd*t; float ph=.35+.65*pow(max(dot(rd,sunDir),0.),4.); L+=fog*tm*ph*sunCol*shadow(q,cone(sunDir,sunSize),1e4)*.08; }
    if(hI<0){ vec3 s=vis?skyView(rd):sky(rd); if(!got){ A=vec3(1); Nn=-rd; dep=1e3; } float w=1.; if(nPort>0&&pb>0.){ float pp=portPdf(lp0,rd); w=pb/(pb+pp); } L+=TT*s*w; break; }
    int k=hI*6; vec4 v0=T(k),e1=T(k+1),e2=T(k+2),u0=T(k+3),u1=T(k+4),u2=T(k+5); int m=int(v0.w); float w0=1.-hB.x-hB.y; vec2 uv=u0.xy*w0+u0.zw*hB.x+u1.xy*hB.y; vec3 p=ro+rd*hT; dist+=hT;
    vec3 g=normalize(cross(e1.xyz,e2.xyz)); vec3 n=normalize(unoct(u1.zw)*w0+unoct(u2.xy)*hB.x+unoct(u2.zw)*hB.y); if(dot(g,rd)>0.){ g=-g; n=-n; if(i==0&&m!=14&&m!=24&&m!=25&&m!=9) inside=1.; } if(dot(n,rd)>0.) n=g;
    if(m==6){ float F=sch(.043,-dot(rd,g)); F=F/(1.+F); if(rnd()<F){ pb=-1.; rd=reflect(rd,g); ro=p+g*2e-4; } else { TT*=vec3(.955,.975,.965); ro=p-g*2e-4; } continue; }
    if(m==7||m==27){ if(rd.y>0.){ TT*=.9; ro=p+vec3(0,2e-4,0); continue; } if(g.y<.5){ TT*=.9; ro=p-g*2e-4; continue; } vec3 wn=waveN(p.xz*(m==27?.35:1.6),m==27?.16/(1.+dist*.004):.016); float F=sch(.02,max(0.,-dot(rd,wn))),q0=max(F,.12); pb=-1.; if(rnd()<q0){ TT*=F/q0; rd=reflect(rd,wn); if(rd.y<0.) rd.y=-rd.y; ro=p+vec3(0,3e-4,0); } else { TT*=(1.-F)/(1.-q0); if(m==27){ vec3 q=vec3(.018,.05,.055); L+=TT*q*(sunCol*max(sunDir.y,0.)*.32+sky(vec3(0,1,0))*2.); if(!got){A=vec3(1);Nn=wn;dep=dist;got=true;} break; } TT*=vec3(.66,.86,.84); rd=normalize(rd+vec3(wn.x,0,wn.z)*.5-vec3(0,.28,0)); ro=p-vec3(0,3e-4,0); } continue; }
    float px0=dist*cone0/max(.25,-dot(rd,g)); if(probe||b>0) px0=.02;
    Surf s=surface(m,uv,e1.w,p,g);
    if(m==22&&!got&&i==0) mask=1.;
    if(m<40&&b<2&&px0<.02){ vec2 d1=u0.zw-u0.xy,d2=u1.xy-u0.xy; float det=d1.x*d2.y-d1.y*d2.x; if(abs(det)>1e-9){ vec3 t=normalize((e1.xyz*d2.y-e2.xyz*d1.y)/det),bb=normalize((e2.xyz*d1.x-e1.xyz*d2.x)/det); n=bump(m,uv,n,t,bb,px0); if(dot(n,-rd)<.02) n=normalize(n-rd*(.02+max(0.,dot(n,rd)))); } }
    if(!got){ got=true; A=max(s.alb,.02); Nn=n; dep=dist; }
    if(m==18){ if(vis) L+=TT*s.emit*lampGain; break; }
    vec3 V=-rd; float nv=max(dot(n,V),1e-3); bool metal=m==12; float F=sch(s.f0,nv)*(1.-s.rough*.45); vec3 dif=metal?vec3(0):s.alb; if(metal) F=1.; if(m==22) F=0.;
    { vec3 l=cone(sunDir,sunSize); float nl=dot(n,l),gl=dot(g,l); if(sunCol.x>1e-5&&((nl>0.&&gl>0.)||s.thru>0.)){ vec3 sh=shadow(p+(gl>0.?g:-g)*4e-4,l,1e4); if(sh.x+sh.y>0.){ vec3 c; if(nl>0.&&gl>0.){ vec3 h=normalize(l+V); float a=max(s.rough*s.rough,.02),a2=a*a,nh=max(dot(n,h),0.),dd=nh*nh*(a2-1.)+1.,D=a2/(PI*dd*dd),kk=a*.5,G=.25/((nl*(1.-kk)+kk)*(nv*(1.-kk)+kk)); c=dif*(1.-F)/PI*(1.-s.thru)+(metal?s.alb:vec3(1))*sch(s.f0,max(dot(h,V),0.))*D*G; } else c=dif*vec3(1.05,1.15,.6)*s.thru/PI; vec3 q=TT*c*abs(nl)*sunCol*sh; L+=b>0?min(q,vec3(clampL)):q; } } }
    if(nLamp>0){ vec4 lp=lamps[min(int(rnd()*float(nLamp)),nLamp-1)]; vec3 l=lp.xyz+normalize(vec3(rnd(),rnd(),rnd())-.5)*lp.w*.8-p; float d2=dot(l,l),d=sqrt(d2); l/=d; float nl=dot(n,l); if(nl>0.&&dot(g,l)>0.){ vec3 q2=TT*dif*vec3(1.,.62,.31)*lampGain*lp.w*lp.w/max(d2,.05)*nl*shadow(p+g*4e-4,l,d-lp.w*.9)*float(nLamp); L+=b>0?min(q2,vec3(clampL)):q2; } }
    float ps=metal?1.:max(clamp(F,0.,.95),.06);
    if(nPort>0&&!metal&&s.thru==0.){ int i=min(int(rnd()*float(nPort)),nPort-1); vec3 l=normalize(pO[i]+pU[i]*rnd()+pV[i]*rnd()-p); float nl=dot(n,l); if(nl>0.&&dot(g,l)>0.&&l.y>-.05){ float pp=portPdf(p,l); if(pp>0.){ vec3 sh=shadow(p+g*4e-4,l,1e4); if(sh.x>0.){ float q=nl/PI*(1.-ps); vec3 c=TT*dif*(1.-F)/PI*nl*sky(l)*sh/pp*(pp/(pp+q)); L+=b>0?min(c,vec3(clampL)):c; } } } }
    b++; if(b>=maxB) break;
    if(rnd()<ps){ float a=max(s.rough*s.rough,.004),r1=rnd(),r2=rnd()*6.2831853,ct=sqrt((1.-r1)/(1.+(a*a-1.)*r1)),st=sqrt(max(0.,1.-ct*ct)); vec3 t,bb; basis(n,t,bb); vec3 h=normalize(t*st*cos(r2)+bb*st*sin(r2)+n*ct); rd=reflect(-V,h); if(dot(rd,g)<=0.) break; TT*=(metal?s.alb:vec3(1))*F/ps; ro=p+g*4e-4; vis=s.rough<.15; pb=-1.; }
    else { TT*=dif*(1.-F)/(1.-ps); if(s.thru>0.&&rnd()<s.thru){ rd=cosine(-n); ro=p-g*4e-4; } else { rd=cosine(n); if(dot(rd,g)<0.) rd=reflect(rd,g); ro=p+g*4e-4; } vis=false; pb=s.thru>0.?-1.:max(dot(rd,n),1e-4)/PI*(1.-ps); lp0=p; }
    if(b>2){ float q=clamp(max(TT.x,max(TT.y,TT.z)),.08,1.); if(rnd()>q) break; TT/=q; }
  }
  if(any(isnan(L))||any(isinf(L))) L=vec3(0);
  if(probe){ oRad=vec4(min(L,vec3(40.)),1.); oAlb=vec4(inside); oNrm=vec4(0); return; }
  if(haze>0.&&dep<999.) L=mix(L,hazeCol,(1.-exp(-dep*haze))*(1.-mask));
  oRad=vec4(L,mask); oAlb=vec4(A,1.); oNrm=vec4(Nn,dep);
}`;

const post = /* glsl */`
precision highp float; precision highp sampler2D; in vec2 vUv; layout(location=0) out vec4 o;
uniform sampler2D a,b,c; uniform float n,ev,pageRef,stepw,sig,vig,alpha; uniform vec3 wb,page; uniform int mode;
${develop}
void main(){ ivec2 q=ivec2(gl_FragCoord.xy);
 if(mode==0){ vec4 r=texelFetch(a,q,0)/n; vec3 al=texelFetch(b,q,0).rgb/n; o=vec4(r.rgb/max(al,.02),r.a); return; }
 if(mode==1){ vec4 c0=texelFetch(a,q,0); vec3 al0=texelFetch(b,q,0).rgb/n; vec4 n0=texelFetch(c,q,0)/n; vec4 s=vec4(0); float w=0.,l0=0.,m0=0.; ivec2 hi=textureSize(a,0)-1;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ ivec2 p=clamp(q+ivec2(i,j)*int(stepw),ivec2(0),hi); vec4 n1=texelFetch(c,p,0)/n; vec3 al=texelFetch(b,p,0).rgb/n; float k=pow(max(dot(n0.xyz,n1.xyz),0.),32.)*exp(-dot(abs(al-al0),vec3(1))*10.)*exp(-abs(n0.w-n1.w)/(n0.w*.03+.02))+1e-4; l0+=k*dot(texelFetch(a,p,0).rgb,vec3(.33)); m0+=k; } l0/=m0;
  for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ ivec2 p=q+ivec2(i,j)*int(stepw); if(any(lessThan(p,ivec2(0)))||any(greaterThan(p,hi))) continue; vec4 c1=texelFetch(a,p,0); vec3 al=texelFetch(b,p,0).rgb/n; vec4 n1=texelFetch(c,p,0)/n; float k=exp(-float(i*i+j*j)*.35),l1=dot(c1.rgb,vec3(.33));
   k*=pow(max(dot(n0.xyz,n1.xyz),0.),48.)*exp(-dot(abs(al-al0),vec3(1))*14.)*exp(-abs(n0.w-n1.w)/(n0.w*.03+.02))*exp(-abs(sqrt(l1)-sqrt(l0))/(sig*sqrt(l0)+1e-3))*step(abs(c1.a-c0.a),.2); s+=c1*k; w+=k; }
  o=w>1e-5?s/w:c0; return; }
 ivec2 sz=textureSize(a,0); vec2 g=vUv*vec2(sz)-.5; ivec2 g0=ivec2(floor(g)); vec2 gf=g-vec2(g0); vec4 r=vec4(0); vec3 lin=vec3(0); for(int j=0;j<2;j++) for(int i=0;i<2;i++){ ivec2 k=clamp(g0+ivec2(i,j),ivec2(0),sz-1); float w=(i==0?1.-gf.x:gf.x)*(j==0?1.-gf.y:gf.y); if(w<1e-4) continue; vec4 t=texelFetch(a,k,0); lin+=w*t.rgb*max(texelFetch(b,k,0).rgb/n,.02); r+=w*t; } vec3 col=developed(lin,ev,wb);
 if(r.a>0.){ float k=dot(lin,vec3(.3333))/pageRef; vec3 pg=page*mix(vec3(.16,.20,.24),vec3(1),clamp(pow(k,.62),0.,1.)); col=mix(col,pg,min(r.a,1.)); }
 vec2 e=vUv*2.-1.; col*=1.-vig*dot(e,e)*.5; o=vec4(col,alpha); }`;

export class PathTracer {
  constructor(renderer) {
    this.r = renderer; const gl = renderer.getContext(); this.ok = !!gl.getExtension('EXT_color_buffer_float') && !!gl.getExtension('EXT_float_blend');
    const v = () => new THREE.Vector3(), f = (x) => ({ value: x }), v4 = () => new THREE.Vector4();
    this.u = { nodeTex: f(null), triTex: f(null), skyTex: f(null), skyGain: f(1), cloudAmt: f(0), groundCol: f(v()), camPos: f(v()), camX: f(v()), camY: f(v()), camZ: f(v()), tanF: f(new THREE.Vector2()), shift: f(new THREE.Vector2()), res: f(new THREE.Vector2()), ortho: f(0), frame: f(0), sunDir: f(v()), sunCol: f(v()), sunSize: f(0.006), fog: f(0), clampL: f(12), maxB: f(7), nLamp: f(0), lamps: f(Array.from({ length: 10 }, v4)), lampGain: f(0), probe0: f(v4()), probe1: f(v4()), probeN: f(v4()), haze: f(0), hazeCol: f(v()), nPort: f(0), pO: f(Array.from({ length: 8 }, v)), pU: f(Array.from({ length: 8 }, v)), pV: f(Array.from({ length: 8 }, v)) };
    const One = THREE.OneFactor;
    this.mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: frag, uniforms: this.u, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: One, blendDst: One, blendSrcAlpha: One, blendDstAlpha: One });
    this.p = { a: f(null), b: f(null), c: f(null), n: f(1), ev: f(1), pageRef: f(1), stepw: f(1), sig: f(0.3), wb: f(new THREE.Vector3(1, 1, 1)), page: f(new THREE.Vector3(1, 1, 1)), mode: f(2), vig: f(0), alpha: f(1), outRes: f(new THREE.Vector2()) };
    this.post = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: post, uniforms: this.p, depthTest: false, depthWrite: false, transparent: true, blending: THREE.NoBlending });
    this.cam = new THREE.Camera(); this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), this.mat);
    this.quad.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.quad); this.n = 0;
  }
  geometry(T) {
    this.packed(pack(T));
  }
  packed(P) {
    for (const k of ['nodeTex', 'triTex']) this.u[k].value?.dispose(); const t = (q) => { const x = new THREE.DataTexture(q.data, q.w, q.h, THREE.RGBAFormat, THREE.FloatType); x.needsUpdate = true; return x; };
    this.u.nodeTex.value = t(P.nodes); this.u.triTex.value = t(P.tris);
  }
  portals(P = []) { this.u.nPort.value = P.length; P.forEach((q, i) => { this.u.pO.value[i].set(...q[0]); this.u.pU.value[i].set(...q[1]); this.u.pV.value[i].set(...q[2]); }); }
  size(w, h) {
    if (this.w === w && this.h === h) return; this.w = w; this.h = h; this.rt?.dispose(); this.t1?.dispose(); this.t2?.dispose();
    const o = { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...o, count: 3 }); this.t1 = new THREE.WebGLRenderTarget(w, h, o); this.t2 = new THREE.WebGLRenderTarget(w, h, o); this.reset();
  }
  reset() { this.n = 0; this.clear = true; }
  draw(m, target) { this.quad.material = m; const ac = this.r.autoClear; this.r.autoClear = false; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); this.r.autoClear = ac; }
  sample(rect) { // one sample per pixel, over the whole target or one tile
    const { r, rt } = this; this.u.res.value.set(this.w, this.h); this.u.frame.value = this.n + (this.seed || 0) * 5000;
    if (this.clear) { rt.scissorTest = false; r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(true, false, false); this.clear = false; }
    if (rect) { rt.scissorTest = true; rt.scissor.set(...rect); } else rt.scissorTest = false;
    this.draw(this.mat, rt);
  }
  show(target = null, passes = 3, sig = 0.35, alpha = 1) {
    const p = this.p, [R, A, N] = this.rt.textures; p.n.value = Math.max(1, this.n); p.b.value = A; p.c.value = N;
    p.mode.value = 0; p.a.value = R; this.draw(this.post, this.t1); let s = this.t1, d = this.t2; p.mode.value = 1; p.sig.value = sig;
    for (let i = 0; i < passes; i++) { p.stepw.value = 1 << i; p.a.value = s.texture; this.draw(this.post, d); [s, d] = [d, s]; }
    p.mode.value = 2; p.a.value = s.texture; p.alpha.value = alpha; this.post.blending = alpha < 1 ? THREE.NormalBlending : THREE.NoBlending; this.draw(this.post, target); this.post.blending = THREE.NoBlending;
  }
  dispose() { this.rt?.dispose(); this.t1?.dispose(); this.t2?.dispose(); this.u.nodeTex.value?.dispose(); this.u.triTex.value?.dispose(); this.mat.dispose(); this.post.dispose(); this.quad.geometry.dispose(); }
}
