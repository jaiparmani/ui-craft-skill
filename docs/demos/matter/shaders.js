// All GLSL for the piece. Positions are in mass-grid cells, origin bottom left, y up.
// The phase grid has exactly twice the resolution of the mass grid.
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
const HASH = `
uint pcg(uint v){ uint s=v*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u; return (w>>22u)^w; }
float hu(uint v){ return float(pcg(v)>>8u)/16777216.; }
float h1(float n){ return hu(floatBitsToUint(n)); }
vec2 h2(float n){ uint a=pcg(floatBitsToUint(n)); return vec2(float(a>>8u)/16777216., hu(a)); }
`;
const NOISE = `
vec3 _m(vec3 x){return x-floor(x*(1./289.))*289.;} vec4 _m(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 _p(vec4 x){return _m(((x*34.)+1.)*x);} 
float sn(vec3 v){ const vec2 C=vec2(1./6.,1./3.); vec3 i=floor(v+dot(v,C.yyy)), x0=v-i+dot(i,C.xxx);
 vec3 g=step(x0.yzx,x0.xyz), l=1.-g, i1=min(g.xyz,l.zxy), i2=max(g.xyz,l.zxy);
 vec3 x1=x0-i1+C.xxx, x2=x0-i2+C.yyy, x3=x0-.5; i=_m(i);
 vec4 p=_p(_p(_p(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
 vec4 j=p-49.*floor(p*(1./49.)), x_=floor(j*(1./7.)), y_=floor(j-7.*x_);
 vec4 x=x_*(2./7.)+(.5/7.-1.), y=y_*(2./7.)+(.5/7.-1.), h=1.-abs(x)-abs(y);
 vec4 b0=vec4(x.xy,y.xy), b1=vec4(x.zw,y.zw), s0=floor(b0)*2.+1., s1=floor(b1)*2.+1., sh=-step(h,vec4(0.));
 vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy, a1=b1.xzyw+s1.xzyw*sh.zzww;
 vec3 p0=vec3(a0.xy,h.x),p1=vec3(a0.zw,h.y),p2=vec3(a1.xy,h.z),p3=vec3(a1.zw,h.w);
 vec4 n=1.79284291400159-.85373472095314*vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3));
 p0*=n.x;p1*=n.y;p2*=n.z;p3*=n.w; vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.); m*=m;
 return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3))); }
`;

export const QUAD_VS = HEAD + `
void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`;

// ---------------------------------------------------------------- particles to grid
export const P2G_VS = HEAD + `
uniform sampler2D uPos,uVel; uniform vec2 uG; uniform int uTW;
flat out vec2 vX; flat out vec2 vV; flat out vec3 vA;
void main(){ ivec2 c=ivec2(gl_VertexID%uTW, gl_VertexID/uTW);
 vec4 P=texelFetch(uPos,c,0), V=texelFetch(uVel,c,0);
 vX=P.xy; vV=V.xy; vA=vec3(P.z,V.z,V.w);
 gl_PointSize=5.; gl_Position=vec4((floor(P.xy)+.5)/uG*2.-1.,0.,1.); }`;
export const P2G_FS = HEAD + `
flat in vec2 vX; flat in vec2 vV; flat in vec3 vA; uniform float uW;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
float w1(float d){ d=abs(d); return d<.5? .75-d*d : d<1.5? .5*(1.5-d)*(1.5-d) : 0.; }
float w(vec2 d){ return w1(d.x)*w1(d.y); }
void main(){ vec2 c=floor(gl_FragCoord.xy);
 float a=w(vX-c-vec2(0.,.5))*uW, b=w(vX-c-vec2(.5,0.))*uW, m=w(vX-c-.5)*uW;
 if(a+b+m<=0.) discard;
 o0=vec4(a*vV.x,b*vV.y,a,b); o1=vec4(m,m*vA.x,m*vA.y,m*vA.z); }`;

export const BLUR_FS = HEAD + `
uniform sampler2D uT; uniform vec2 uD,uOut; out vec4 o;
void main(){ vec2 s=1./vec2(textureSize(uT,0)), u=gl_FragCoord.xy/uOut; vec2 d=uD*s;
 o=texture(uT,u)*.2270270+(texture(uT,u+d*1.3846154)+texture(uT,u-d*1.3846154))*.3162162+(texture(uT,u+d*3.2307692)+texture(uT,u-d*3.2307692))*.0702703; }`;

// Cell classification: density, solid flag, fluid flag, target divergence.
export const CELL_FS = HEAD + `
uniform sampler2D uAux,uPh; uniform float uDt,uGasRest; out vec4 o;
void main(){ ivec2 c=ivec2(gl_FragCoord.xy), g=textureSize(uAux,0);
 vec4 A=texelFetch(uAux,c,0); float r=A.x, inv=1./max(r,1e-4), s=A.y*inv, ion=A.w*inv;
 float ph=texture(uPh,(vec2(c)+.5)/vec2(g)).x;
 bool wall=c.x==0||c.y==0||c.x==g.x-1||c.y==g.y-1;
 float solid=(wall||ph>.5)?1.:0.;
 float fluid=(solid<.5&&r>mix(.36,.03,s))?1.:0.;
 float liq=clamp((r-1.)*9.,0.,12.);
 float gas=clamp((r/uGasRest-1.)*22.,-9.,20.);
 float D=mix(liq,gas,s)*(1.-.85*ion);
 o=vec4(r,solid,fluid,D); }`;

// Normalise momentum, add every body force. Output (new uv, old uv).
export const FORCE_FS = HEAD + NOISE + `
uniform sampler2D uMom,uAux,uBl,uCell; uniform vec2 uG,uGrav; uniform float uDt,uCoh,uDrag,uBath,uTime,uStir;
uniform vec4 uPtr[5]; uniform vec4 uPtb[5]; uniform vec4 uSh[4]; out vec4 o;
vec4 cell(ivec2 c){ return texelFetch(uCell,clamp(c,ivec2(0),ivec2(uG)-1),0); }
vec2 bodyAt(vec2 x, float s, float th, float ion){
 vec2 f=uGrav*(1.-s)*(1.-ion);
 f-=uGrav*s*clamp(th-uBath,-.5,.5)*3.6*(1.-ion);
 f-=uGrav*(1.-s)*clamp(th-uBath,-.5,.5)*.12;
 for(int i=0;i<4;i++){ vec4 k=uSh[i]; if(k.w<=0.) continue; vec2 d=x-k.xy; float r=length(d)+1e-3, R=k.z*190.;
  float q=(r-R)/9.; f+=d/r*exp(-q*q)*k.w*5200.*exp(-k.z*3.2); }
 return f; }
vec2 stir(vec2 x, vec2 v){ 
 for(int i=0;i<5;i++){ if(uPtb[i].z<=0.) continue; vec2 d=x-uPtr[i].xy; float q=exp(-dot(d,d)/(uPtb[i].y*uPtb[i].y));
  float sp=length(uPtr[i].zw); v=mix(v,uPtr[i].zw,clamp(q*uStir*smoothstep(4.,40.,sp),0.,.92)); }
 return v; }
void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec4 M=texelFetch(uMom,c,0);
 vec2 old=vec2(M.z>1e-5?M.x/M.z:0., M.w>1e-5?M.y/M.w:0.), v=old;
 vec4 A=texelFetch(uAux,c,0), AL=texelFetch(uAux,max(c-ivec2(1,0),0),0), AB=texelFetch(uAux,max(c-ivec2(0,1),0),0);
 vec4 au=A+AL, av=A+AB; au/=max(au.x,1e-4); av/=max(av.x,1e-4);
 vec2 xu=vec2(c)+vec2(0.,.5), xv=vec2(c)+vec2(.5,0.);
 vec2 fu=bodyAt(xu,au.y,au.z,au.w), fv=bodyAt(xv,av.y,av.z,av.w);
 float B=texelFetch(uBl,c,0).x, BL=texelFetch(uBl,max(c-ivec2(1,0),0),0).x, BB=texelFetch(uBl,max(c-ivec2(0,1),0),0).x;
 v.x+=uDt*(fu.x+uCoh*(1.+2.2*(1.-smoothstep(.45,.95,max(B,BL))))*clamp(min(B,1.)-min(BL,1.),-.4,.4)*(1.-au.y));
 v.y+=uDt*(fv.y+uCoh*(1.+2.2*(1.-smoothstep(.45,.95,max(B,BB))))*clamp(min(B,1.)-min(BB,1.),-.4,.4)*(1.-av.y));
 v=vec2(stir(xu,v).x,stir(xv,v).y);
 v*=exp(-uDt*(uDrag+vec2(au.y,av.y)*.7));
 vec4 C=cell(c),CL=cell(c-ivec2(1,0)),CB=cell(c-ivec2(0,1));
 if(C.y>.5||CL.y>.5) v.x=0.; if(C.y>.5||CB.y>.5) v.y=0.;
 o=vec4(v,old); }`;

export const VISC_FS = HEAD + `
uniform sampler2D uV,uMom,uCell; uniform float uK; out vec4 o;
void main(){ ivec2 c=ivec2(gl_FragCoord.xy), g=textureSize(uV,0)-1; vec4 V=texelFetch(uV,c,0); vec2 sum=vec2(0.), n=vec2(1e-4);
 ivec2 e[4]=ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));
 for(int i=0;i<4;i++){ ivec2 q=clamp(c+e[i],ivec2(0),g); vec2 w=step(vec2(.02),texelFetch(uMom,q,0).zw); float s=texelFetch(uCell,q,0).y; w=max(w,vec2(s)); sum+=w*texelFetch(uV,q,0).xy*(1.-s); n+=w; }
 vec4 C=texelFetch(uCell,c,0); vec2 k=C.y>.5?vec2(0.):vec2(uK*smoothstep(.4,.9,C.x));
 o=vec4(mix(V.xy,sum/n,k*step(1.,n)),V.zw); }`;

// Pressure texture: x = pressure, y = kind (0 air, 1 fluid, 2 solid), z = right-hand side.
export const RHS_FS = HEAD + `
uniform sampler2D uV,uCell,uPr; out vec4 o;
void main(){ ivec2 c=ivec2(gl_FragCoord.xy), g=textureSize(uV,0)-1; vec4 C=texelFetch(uCell,c,0);
 float k=C.y>.5?2.:C.z>.5?1.:0.;
 vec2 v=texelFetch(uV,c,0).xy; float r=c.x<g.x?texelFetch(uV,c+ivec2(1,0),0).x:0., t=c.y<g.y?texelFetch(uV,c+ivec2(0,1),0).y:0.;
 o=vec4(k==1.?texelFetch(uPr,c,0).x*.985:0.,k,r-v.x+t-v.y-C.w,0.); }`;
export const PRES_FS = HEAD + `
uniform sampler2D uPr; uniform int uPar; uniform float uOm; out vec4 o;
void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec4 P=texelFetch(uPr,c,0); o=P; if(P.y!=1.||((c.x+c.y)&1)!=uPar) return;
 vec2 a=texelFetch(uPr,c+ivec2(1,0),0).xy,b=texelFetch(uPr,c-ivec2(1,0),0).xy,d=texelFetch(uPr,c+ivec2(0,1),0).xy,e=texelFetch(uPr,c-ivec2(0,1),0).xy;
 float s=(a.y==2.?P.x:a.x)+(b.y==2.?P.x:b.x)+(d.y==2.?P.x:d.x)+(e.y==2.?P.x:e.x);
 o.x=clamp(mix(P.x,(s-P.z)*.25,uOm),-4000.,4000.); }`;
export const PROJ_FS = HEAD + `
uniform sampler2D uPr,uV; out vec4 o;
void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec4 V=texelFetch(uV,c,0); vec2 P=texelFetch(uPr,c,0).xy, L=texelFetch(uPr,max(c-ivec2(1,0),0),0).xy, B=texelFetch(uPr,max(c-ivec2(0,1),0),0).xy;
 vec2 v=V.xy; if(P.y==2.||L.y==2.) v.x=0.; else if(P.y+L.y>0.) v.x-=P.x-L.x;
 if(P.y==2.||B.y==2.) v.y=0.; else if(P.y+B.y>0.) v.y-=P.x-B.x;
 o=vec4(clamp(v,-420.,420.),V.zw); }`;

// Ripples on the melt: a wave equation pushed by the flow underneath and by the unrest of a hot liquid. x = height, y = previous, z = curvature.
export const WAVE_FS = HEAD + NOISE + `
uniform sampler2D uWv,uV,uCell,uBl; uniform float uTime,uDamp,uBath,uAgit; out vec4 o;
void main(){ ivec2 c=ivec2(gl_FragCoord.xy), g=textureSize(uWv,0)-1; vec4 W=texelFetch(uWv,c,0), C=texelFetch(uCell,c,0); float s=0.;
 for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ if(i==0&&j==0) continue; ivec2 q=clamp(c+ivec2(i,j),ivec2(0),g); float k=(i==0||j==0)?4.:1.; s+=k*(texelFetch(uCell,q,0).y<.5?texelFetch(uWv,q,0).x:W.x); }
 float lap=(s-20.*W.x)/6.; float q=0.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 v=texelFetch(uV,clamp(c+ivec2(i,j)*2,ivec2(0),g),0).xy; float k=dot(v,v); q+=k/(1.+sqrt(k)/50.)/9.; }
 float n=sn(vec3(vec2(c)*.075,uTime*.55))+.6*sn(vec3(vec2(c)*.15+9.,uTime*.8));
 float h=W.x+(W.x-W.y)*uDamp+.24*lap+.12*(lap-W.z)-.010*W.x-.0000060*q+n*.0105*uAgit*(.6+.7*clamp(uBath-1.,0.,1.));
 vec4 bl=texelFetch(uBl,c,0); float in_=smoothstep(.4,.75,bl.x-bl.y)*step(C.y,.5); h*=mix(.7,1.,in_); o=vec4(clamp(h,-6.,6.),W.x,lap,0.); }`;

// ---------------------------------------------------------------- phase field and heat
// F = (solid order, temperature, lattice angle, grain id)   M = (temperature when frozen, clock when frozen, nucleus xy)
export const PHASE_FS = HEAD + HASH + `
uniform sampler2D uF,uM,uAux; uniform vec2 uP; uniform int uFirst,uFrame; uniform float uClock;
uniform float uBath,uFold,uAni,uLat,uGrow,uNuc,uAnn,uKb,uHs; uniform vec2 uMob; uniform float uKind;
uniform vec4 uPtr[5]; uniform vec4 uPtb[5]; uniform vec4 uSh[4];
layout(location=0) out vec4 oF; layout(location=1) out vec4 oM;
ivec2 cl(ivec2 c){ return clamp(c,ivec2(0),ivec2(uP)-1); }
void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec2 x=(vec2(c)+.5)*.5; // in mass cells
 vec4 n[9]; int k=0; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++) n[k++]=texelFetch(uF,cl(c+ivec2(i,j)),0);
 vec4 C=n[4], Me=texelFetch(uM,c,0); float p=C.x,T=C.y;
 vec4 A=texture(uAux,(vec2(c)+.5)/uP); float mass=smoothstep(.10,.34,A.x), gas=A.y/max(A.x,1e-3);
 float lapP=(4.*(n[1].x+n[3].x+n[5].x+n[7].x)+n[0].x+n[2].x+n[6].x+n[8].x-20.*p)/6.;
 float lapT=(4.*(n[1].y+n[3].y+n[5].y+n[7].y)+n[0].y+n[2].y+n[6].y+n[8].y-20.*T)/6.;
 float px=(n[5].x-n[3].x)*.5, py=(n[7].x-n[1].x)*.5, pxx=n[5].x+n[3].x-2.*p, pyy=n[7].x+n[1].x-2.*p, pxy=(n[8].x+n[0].x-n[2].x-n[6].x)*.25;
 // a molten cell takes the lattice of the solid that reaches it
 if(p<.1){ int b=-1; float m=.1; for(int i=0;i<9;i++) if(i!=4&&n[i].x>m){ m=n[i].x; b=i; }
  if(b>=0){ C.zw=n[b].zw; Me.zw=texelFetch(uM,cl(c+ivec2(b%3-1,b/3-1)),0).zw; } else if(p<.01) C.w=0.; }
 float g2=px*px+py*py, psi=atan(py,px), a=1., aniso=lapP, mob=1.;
 if(g2>1e-9){ float t=uFold*(psi-C.z);
  if(uAni>0.){ a=1.+uAni*cos(t); float a1=-uAni*uFold*sin(t), a2=-uAni*uFold*uFold*cos(t), s2=sin(2.*psi), c2=cos(2.*psi);
   aniso=a*a*lapP+a*a1*(s2*(pyy-pxx)+2.*c2*pxy)-.5*(a1*a1+a*a2)*(2.*s2*pxy-lapP-c2*(pyy-pxx)); }
  if(uKind==1.){ float q=abs(sin(2.*(psi-C.z))); mob=mix(uMob.x,uMob.y,q); }
  if(uKind==3.){ float q=abs(cos(psi-C.z)); mob=mix(uMob.x,uMob.y,pow(q,5.)); }
 }
 float und=1.-T, m=.286*atan(uLat>.8?10.*und:14.*und);
 float dp=.62*uGrow*mob*(.111*aniso+p*(1.-p)*(p-.5+m));
 if(dp>0.) dp*=mass*(1.-smoothstep(.3,.7,gas));
 // superheated solid lets go everywhere, and earliest along grain boundaries
 float edge=0.; for(int i=0;i<9;i++) if(i!=4&&n[i].x>.4&&abs(n[i].w-C.w)>1e-4) edge+=.125;
 dp-=p*(.03*smoothstep(1.05,1.35,T)+edge*.05*smoothstep(.985,1.06,T));
 dp-=p*.03*(1.-smoothstep(.03,.12,A.x));
 float shock=0.; for(int i=0;i<4;i++){ vec4 q=uSh[i]; if(q.w<=0.) continue; float r=length(x-q.xy), d=(r-q.z*190.)/6.; shock=max(shock,exp(-d*d)*q.w*exp(-q.z*2.4));
  if(r<11.*q.w&&q.z<.05&&hu(uint(c.x/2+c.y/2*4096)+uint(uFrame))>.55) dp-=p*.16; }
 // nucleation: rare near the melting point, sudden in a quench, certain when an undercooled melt is struck
 if(uFirst==1&&p<.05&&mass>.5&&gas<.3&&und>.02){ ivec2 bk=c/4; uint sd=uint(bk.x+bk.y*4096)+uint(uFrame)*16777259u; float r=hu(sd);
  bool wall=c.x<6||c.y<6||c.x>int(uP.x)-7;
  float pr=uNuc*(6e-7*smoothstep(.1,.22,und)+1.6e-5*smoothstep(.3,.55,und)+5e-4*smoothstep(.62,.95,und))*(wall?9.:1.)+shock*.012*smoothstep(.02,.08,und)*uNuc;
  for(int i=0;i<5;i++) if(uPtb[i].x<0.&&length(x-uPtr[i].xy)<2.5) pr+=.006*smoothstep(.03,.12,und);
  vec2 ctr=(vec2(bk)+.5)*4.; if(r<pr&&length(vec2(c)+.5-ctr)<2.3){ p=1.; dp=0.; C.z=hu(sd+77u)*6.2831853/uFold; C.w=.02+.98*hu(sd+991u); Me=vec4(.95,uClock,ctr); } }
 // annealing: ragged boundaries straighten, small grains are eaten
 if(uAnn>0.&&p>.9&&T>.55&&uFirst==1){ int same=0,b=-1; for(int i=0;i<9;i++) if(i!=4){ if(abs(n[i].w-C.w)<1e-4) same++; else if(n[i].x>.9) b=i; }
  if(b>=0&&same<=3&&hu(uint(c.x+c.y*4096)+uint(uFrame)*7919u)<uAnn*smoothstep(.55,.98,T)){ C.zw=n[b].zw; Me.zw=texelFetch(uM,cl(c+ivec2(b%3-1,b/3-1)),0).zw; } }
 float pn=clamp(p+dp,0.,1.);
 if(p<.5&&pn>=.5){ Me.x=T; Me.y=uClock; }
 // heat: conduction, latent heat, the bath, the matter carried through, and the hands
 float y=(x.y/(uP.y*.5))*2.-1.; float grad=-y*(.05*smoothstep(1.,1.6,uBath)+.16*smoothstep(1.7,2.,uBath)*(1.-smoothstep(2.1,2.4,uBath)));
 float dT=.15*lapT+uLat*(pn-C.x)*step(.001,p)+uKb*(uBath+grad-T);
 if(A.x>.05&&p<.5) dT+=.006*(1.-gas)*(A.z/max(A.x,1e-3)-T);
 for(int i=0;i<5;i++){ if(uPtb[i].x==0.) continue; vec2 d=x-uPtr[i].xy; float q=exp(-dot(d,d)/(uPtb[i].y*uPtb[i].y*.55)); dT+=uPtb[i].x*q*uHs*(uPtb[i].x>0.?1.:smoothstep(-.35,.1,T)); }
 oF=vec4(pn,clamp(T+dT,-.4,4.4),C.zw); oM=Me; }`;

export const COPY_FS = HEAD + `uniform sampler2D uT; out vec4 o; void main(){ o=texelFetch(uT,ivec2(gl_FragCoord.xy),0); }`;
export const RESCALE_FS = HEAD + `uniform sampler2D uT; uniform vec2 uS; out vec4 o; void main(){ vec2 g=vec2(textureSize(uT,0)); o=texelFetch(uT,ivec2(clamp(gl_FragCoord.xy/uS*g,vec2(0.),g-1.)),0); }`;

// ---------------------------------------------------------------- grid to particles
const LATTICE = `
vec2 rot(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x-s*v.y,s*v.x+c*v.y); }
vec2 site(vec2 x, vec4 F, vec4 M, float kind, float L, vec2 jit){
 vec2 o=M.zw*.5, q=rot(x-o,-F.z), t;
 if(kind==0.){ vec2 b=vec2(L,L*1.7320508); vec2 a=round(q/b)*b, e=(floor(q/b)+.5)*b; t=dot(q-a,q-a)<dot(q-e,q-e)?a:e; }
 else if(kind==1.) t=round(q/L)*L;
 else if(kind==2.){ float r=length(q), n=max(6.,floor(r*6.2831853/(L*1.1))), a=atan(q.y,q.x); a=round(a/6.2831853*n)/n*6.2831853; return o+rot(vec2(cos(a),sin(a))*r,F.z)+jit*L*.16; }
 else { float r=round(q.y/L); t=vec2((round(q.x/(L*2.4)-r*.5)+r*.5)*L*2.4+jit.x*L*1.5,r*L); return o+rot(t+vec2(0.,jit.y*L*.14),F.z); }
 return o+rot(t+jit*L*.24,F.z); }`;
export const UPDATE_FS = HEAD + HASH + NOISE + LATTICE + `
uniform sampler2D uPos,uVel,uGv,uPh,uF,uM,uBl; uniform vec2 uG; uniform float uDt,uFlip,uTime,uKind,uL,uBath,uAgit;
uniform vec4 uPtr[5]; uniform vec4 uPtb[5]; uniform vec2 uElec,uGrav; uniform float uArms;
layout(location=0) out vec4 oP; layout(location=1) out vec4 oV;
void samp(vec2 x,out vec2 nw,out vec2 od){ vec4 a=texture(uGv,(x+vec2(.5,0.))/uG), b=texture(uGv,(x+vec2(0.,.5))/uG); nw=vec2(a.x,b.y); od=vec2(a.z,b.w); }
// discharge channels: angular wells around the electrode that wander and fork on their way out
vec2 filament(vec2 x, vec2 e, float sgn, float r1){
 vec2 d=x-e; float r=length(d)+.5; vec2 er=d/r, et=vec2(-er.y,er.x);
 float w=(sn(vec3(x*.021,uTime*.23))*.9+sn(vec3(x*.055+7.,uTime*.5))*.34+sn(vec3(x*.14+3.,uTime*.9))*.12)*smoothstep(0.,60.,r);
 float a=atan(d.y,d.x)+w*.62+uTime*.03; 
 float f1=smoothstep(26.,60.,r), f2=smoothstep(74.,130.,r);
 float A=uArms, tq=sin(a*A)*A*(1.-f1*.55)+sin(a*A*2.)*A*2.*f1*(1.-f2*.4)*.8+sin(a*A*4.)*A*4.*f2*.45; tq*=5./A;
 float tang=-tq*r*.055; tang=clamp(tang,-85.,85.);
 return et*tang+er*sgn*(26.+42.*r1); }
void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec4 P=texelFetch(uPos,c,0), V=texelFetch(uVel,c,0);
 vec2 x=P.xy, u=x/uG; float s=P.z, seed=P.w; vec2 h=h2(seed); vec4 ph=texture(uPh,u);
 float yb=u.y*2.-1., wallQ=smoothstep(.72,1.,abs(yb));
 float goal=mix(ph.y,ph.y-yb*.30*smoothstep(2.,2.35,uBath),s), rate=mix(7.,mix(.45,7.,wallQ),s);
 rate=mix(rate,9.,smoothstep(.12,.7,abs(ph.y-V.z)-.30*s)); // a real change of bath still reaches everything quickly
 float th=V.z+(goal-V.z)*(1.-exp(-uDt*rate));
 float tb=2.+(h.x-.5)*.10+.10*sn(vec3(x*.045,7.)), want=smoothstep(tb-.05,tb+.05,th); s+=clamp(want-s,-uDt*1.3,uDt*2.4);
 float ion=smoothstep(2.94,3.3,th+(h.y-.5)*.12); vec2 v;
 if(ph.x>.5&&s<.7){
  ivec2 pc=ivec2(clamp(x*2.,vec2(0.),uG*2.-1.)); vec4 F=texelFetch(uF,pc,0), M=texelFetch(uM,pc,0);
  vec2 t=site(x,F,M,uKind,uL,h-.5); float q=smoothstep(.72,1.05,th)*uAgit;
  t+=q*uL*.2*vec2(sin(uTime*(19.+h.x*9.)+h.y*40.),cos(uTime*(17.+h.y*11.)+h.x*40.));
  vec2 d=t-x; float dl=length(d); if(dl>2.5) d*=2.5/dl; x+=d*(1.-exp(-uDt*14.)); v=vec2(0.); s=max(0.,s-uDt*3.);
 } else {
  vec2 nw,od; samp(x,nw,od); v=mix(nw,V.xy+nw-od,uFlip*(1.-s*.75));
  if(s>.05){ float e=.6; vec3 q=vec3(x*.034,uTime*.17); vec2 cu=vec2(sn(q+vec3(0.,e*.05,0.))-sn(q-vec3(0.,e*.05,0.)),-(sn(q+vec3(e*.05,0.,0.))-sn(q-vec3(e*.05,0.,0.))));
   v+=s*(1.-ion)*cu*46.*uDt*(.6+uBath*.5); }
  vec2 mid=x+v*uDt*.5,n2,o2; samp(mid,n2,o2); vec2 go=mix(n2,v,s>.5?.25:.15);
  // bubbles climb and droplets fall through each other, even inside one cell
  { vec4 b=texture(uBl,u); float gf=clamp(b.y/max(b.x,1e-3),0.,1.); go+=normalize(uGrav+vec2(0.,-1e-3))*(1.-ion)*mix(95.*gf,-120.*(1.-gf),s)*smoothstep(.1,.4,b.x); }
  // vapour evens itself out: drift down the density gradient, so a cloud always fills its glass
  if(s>.05){ vec2 e2=2.5/uG; vec2 gr=vec2(texture(uBl,u+vec2(e2.x,0.)).x-texture(uBl,u-vec2(e2.x,0.)).x,texture(uBl,u+vec2(0.,e2.y)).x-texture(uBl,u-vec2(0.,e2.y)).x);
   vec2 dr=-gr/(texture(uBl,u).x+.12)*140.; dr*=min(1.,110./(length(dr)+1e-3)); go+=s*(1.-ion)*dr; }
  if(ion>0.){ vec2 e=uElec; float best=1e9; for(int i=0;i<5;i++) if(uPtb[i].z>0.){ float l=length(x-uPtr[i].xy); if(l<best){best=l;e=uPtr[i].xy;} }
   float sg=h.x<.72?1.:-1.; vec2 f=filament(x,e,sg,h.y); float stray=step(.9,h.y); vec2 fv=mix(f,v*.6,stray*.8);
   go=mix(go,fv,ion*.92); v=mix(v,fv,ion*.5);
   // channels end on the glass: carriers that arrive start again at the electrode
   vec2 b=min(x,uG-x); float lr=length(x-e); if((sg>0.&&min(b.x,b.y)<2.5)||(sg<0.&&lr<3.)){ if(h1(seed+uTime)<ion*uDt*6.){ vec2 k=h2(seed+uTime*1.7); if(sg>0.) x=e+(k-.5)*5.; else x=mix(vec2(1.5),uG-1.5,k); } } }
  x+=go*uDt;
 }
 vec2 lo=vec2(1.04), hi=uG-1.04; if(x.x<lo.x||x.x>hi.x) v.x*=-.1; if(x.y<lo.y||x.y>hi.y) v.y*=-.1; x=clamp(x,lo,hi);
 if(any(isnan(x))||any(isnan(v))){ x=uG*h; v=vec2(0.); }
 oP=vec4(x,s,seed); oV=vec4(clamp(v,-420.,420.),th,ion); }`;

// Change the particle count without a visible jump: a prefix is an even subsample, extras split existing ones.
export const RESAMPLE_FS = HEAD + HASH + `
uniform sampler2D uPos,uVel; uniform int uTW,uOldN; uniform vec2 uScale; layout(location=0) out vec4 oP; layout(location=1) out vec4 oV;
void main(){ ivec2 c=ivec2(gl_FragCoord.xy); int i=c.x+c.y*uTW, j=i%uOldN; ivec2 q=ivec2(j%uTW,j/uTW);
 oP=texelFetch(uPos,q,0); oV=texelFetch(uVel,q,0); oP.xy*=uScale; if(i>=uOldN){ vec2 k=h2(float(i)*.731+1.); oP.w=hu(uint(i)*31u+5u)*1000.+1.; oP.xy+=(k-.5)*.7; } }`;

// ---------------------------------------------------------------- drawing
export const DENS_VS = HEAD + `
uniform sampler2D uPos,uVel; uniform vec2 uG; uniform int uTW; uniform float uSize; flat out vec3 vA;
void main(){ ivec2 c=ivec2(gl_VertexID%uTW, gl_VertexID/uTW); vec4 P=texelFetch(uPos,c,0), V=texelFetch(uVel,c,0);
 vA=vec3(P.z,V.z,V.w); gl_PointSize=uSize; gl_Position=vec4((P.xy-1.)/(uG-2.)*2.-1.,0.,1.); }`;
export const DENS_FS = HEAD + `
flat in vec3 vA; uniform float uW; out vec4 o; void main(){ vec2 d=gl_PointCoord*2.-1.; float r=dot(d,d); if(r>1.) discard; float w=uW*(1.-r)*(1.-r); o=vec4(w,w*vA.x,w*vA.y,w*vA.z); }`;

// Fine ink: one mark per particle. x = lattice, y = vapour specks, z = discharge.
export const INK_VS = HEAD + HASH + `
uniform sampler2D uPos,uVel,uPh; uniform vec2 uG; uniform int uTW; uniform float uPx,uW,uKind; flat out vec3 vI; flat out float vS;
void main(){ ivec2 c=ivec2(gl_VertexID%uTW, gl_VertexID/uTW); vec4 P=texelFetch(uPos,c,0), V=texelFetch(uVel,c,0);
 float ph=smoothstep(.5,.9,texture(uPh,P.xy/uG).x); float s=P.z*(1.-ph), ion=V.w*P.z;
 float h=hu(uint(gl_VertexID)*7u+3u); float fly=s*(1.-ion);
 vI=vec3(ph*uW,fly*step(.86,h)*.55,ion*uW); vS=max(1.,uPx*(ph>.1?1.05:fly>.5?.7+.9*h:1.25)); gl_PointSize=ceil(vS)+1.;
 gl_Position=vec4((P.xy-1.)/(uG-2.)*2.-1.,0.,1.); if(ph+s<.02) gl_Position=vec4(9.,9.,0.,1.); }`;
export const INK_FS = HEAD + `
flat in vec3 vI; flat in float vS; out vec4 o; void main(){ float n=ceil(vS)+1.; float r=length((gl_PointCoord-.5)*n); float a=clamp(vS*.5+.5-r,0.,1.); if(a<=0.) discard; o=vec4(vI*a,1.); }`;

export const STATS_FS = HEAD + `
uniform sampler2D uAux,uPh,uGv; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy/32.; float so=0.,ga=0.,io=0.,en=0.,ma=0.;
 for(int j=0;j<4;j++) for(int i=0;i<4;i++){ vec2 q=u+(vec2(i,j)-1.5)/128.; vec4 A=texture(uAux,q); float p=smoothstep(.3,.7,texture(uPh,q).x); so+=A.x*p; ga+=A.y*(1.-p); io+=A.w; en+=A.x*(1.-p)*length(texture(uGv,q).xy); ma+=A.x; }
 o=vec4(so,ga-io*.999,io,en)/max(16.,1e-3); o.y=max(o.y,0.); }`;
export const PROBE_FS = HEAD + `
uniform sampler2D uF,uS; uniform vec2 uX; out vec4 o; void main(){ if(gl_FragCoord.x<1.){ o=texelFetch(uF,ivec2(uX*2.),0); return; }
 vec4 a=vec4(0.); for(int j=0;j<32;j++) for(int i=0;i<32;i++) a+=texelFetch(uS,ivec2(i,j),0); o=a/1024.; }`;

export const COMP_FS = HEAD + HASH + NOISE + LATTICE + `
uniform sampler2D uWv,uD,uDw,uInk,uPh,uF,uM,uGv,uLut,uAux; uniform vec2 uRes,uG; uniform float uCell,uPol,uKind,uMetal,uTime,uFlow,uDpr,uBath;
uniform vec2 uGam; uniform vec3 uTint,uInkC,uHalo,uVap; uniform vec4 uPtr[5]; uniform vec4 uPtb[5]; uniform vec4 uSh[4]; out vec4 o;
const vec3 PLATE=vec3(.905,.925,.900);
vec3 lut(float g){ return texture(uLut,vec2(clamp(g,0.,2390.)/2400.,.5)).rgb; }
float line(float d,float w,float px){ return 1.-smoothstep(w*.5-px*.5,w*.5+px*.5,abs(d)); }
// the glass plate: a ruled counting grid, the thing every lens in the piece bends
vec3 plate(vec2 p){ float px=1./uCell; vec3 c=PLATE; vec2 m=uG*.5; vec2 q=p-m; float S=24.;
 vec2 f=abs(fract(q/S+.5)-.5)*S, g=abs(fract(q/(S*.2)+.5)-.5)*S*.2;
 float a=max(line(f.x,.17,px),line(f.y,.17,px));
 float b=0.; vec2 near=step(f.yx,vec2(1.0)); b=max(line(g.x,.13,px)*near.x,line(g.y,.13,px)*near.y);
 c*=1.-.17*a-.24*b*(1.-a); 
 float v=length(q/uG); c*=1.02-.10*v*v; return c; }
float warm(vec2 u){ vec4 a=texture(uDw,u); return a.z/max(a.x,.05); }
float hgt(vec2 u){ vec4 a=texture(uDw,u); return smoothstep(.12,.86,a.x-a.y); }
float stressAt(vec2 x){ float g=0.; for(int i=0;i<5;i++) if(uPtb[i].z>0.&&uPtb[i].x!=0.){ float r=length(x-uPtr[i].xy); g+=520./(1.+r*r/160.); }
 for(int i=0;i<4;i++) if(uSh[i].w>0.){ float r=length(x-uSh[i].xy), d=(r-uSh[i].z*190.)/7.; g+=620.*exp(-d*d)*uSh[i].w*exp(-uSh[i].z*2.2); } return g; }
void main(){ vec2 uv=gl_FragCoord.xy/uRes, x=1.+uv*(uG-2.); vec2 t=1./vec2(textureSize(uD,0)), tw=1./vec2(textureSize(uDw,0));
 vec4 D=texture(uD,uv), W=texture(uDw,uv); vec4 ph=texture(uPh,x/uG); float px=1./uCell;
 // ---- which grain owns this pixel: a smooth vote over the neighbourhood gives straight clean boundaries
 vec2 q=x*2.-.5; ivec2 c0=ivec2(floor(q+.5)); vec2 fr=q-vec2(c0); vec4 Fs[9]; float ws[9]; int k=0; ivec2 lim=ivec2(uG)*2-1;
 float sol=0.;
 for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 e=vec2(i,j)-fr; vec2 w=max(vec2(0.),vec2(1.5)-abs(e)); w=mix(.5*w*w,.75-e*e,step(abs(e),vec2(.5))); vec4 f=texelFetch(uF,clamp(c0+ivec2(i,j),ivec2(0),lim),0); Fs[k]=f; ws[k]=w.x*w.y; sol+=f.x*ws[k]; ws[k]*=step(.2,f.x); k++; }
 int bi=4; float b1=-1.,b2=0.; for(int i=0;i<9;i++){ float s=0.; for(int j=0;j<9;j++) if(abs(Fs[i].w-Fs[j].w)<1e-4) s+=ws[j]; if(s>b1+1e-5){ if(abs(Fs[i].w-Fs[bi].w)>1e-4) b2=b1; b1=s; bi=i; } else if(abs(Fs[i].w-Fs[bi].w)>1e-4) b2=max(b2,s); }
 vec4 F=Fs[bi]; vec4 M=texelFetch(uM,clamp(c0+ivec2(bi%3-1,bi/3-1),ivec2(0),lim),0);
 float bound=b2>0.?1.-smoothstep(0.,.34,b1-b2):0.;
 float aw=max(fwidth(sol),.02); float mS=smoothstep(.5-aw,.5+aw,sol); { float b=mix(D.x,W.x,.55); mS*=smoothstep(.36,.36+max(fwidth(b),.02)*1.5,b); }
 // ---- liquid
 float liqD=max(mix(D.x-D.y,W.x-W.y,.5),0.); liqD=max(liqD,smoothstep(.62,.8,W.x-W.y)*.95); float la=max(fwidth(liqD),.02); float mL=smoothstep(.46-la,.46+la,liqD)*(1.-mS);
 vec2 gn=vec2(texture(uD,uv+vec2(t.x,0.)).x-texture(uD,uv-vec2(t.x,0.)).x,texture(uD,uv+vec2(0.,t.y)).x-texture(uD,uv-vec2(0.,t.y)).x);
 vec2 gw=vec2(hgt(uv+vec2(tw.x*2.,0.))-hgt(uv-vec2(tw.x*2.,0.)),hgt(uv+vec2(0.,tw.y*2.))-hgt(uv-vec2(0.,tw.y*2.)));
 vec4 gv=texture(uGv,x/uG);
 float e=2.5; vec2 gx1=texture(uGv,(x+vec2(e,0.))/uG).xy, gx0=texture(uGv,(x-vec2(e,0.))/uG).xy, gy1=texture(uGv,(x+vec2(0.,e))/uG).xy, gy0=texture(uGv,(x-vec2(0.,e))/uG).xy;
 float sxx=(gx1.x-gx0.x-gy1.y+gy0.y)*.5, sxy=(gy1.x-gy0.x+gx1.y-gx0.y)*.5, curl=(gx1.y-gx0.y-gy1.x+gy0.x)*.5; sxx/=e; sxy/=e; curl/=e; float dv=abs(gx1.x-gx0.x+gy1.y-gy0.y)*.5/e; float shear=length(vec2(sxx,sxy))*smoothstep(.78,.98,W.x)*(1.-smoothstep(9.,22.,dv))*(1.-smoothstep(1.12,1.3,W.x)); shear/=1.+shear/60.;
 vec4 wv=texture(uWv,x/uG); vec2 we=1.5/uG; { vec2 wd=1.3/uG; wv.z=wv.z*.36+.16*(texture(uWv,x/uG+wd).z+texture(uWv,x/uG-wd).z+texture(uWv,x/uG+vec2(wd.x,-wd.y)).z+texture(uWv,x/uG+vec2(-wd.x,wd.y)).z); } vec2 wg=vec2(texture(uWv,x/uG+vec2(we.x,0.)).x-texture(uWv,x/uG-vec2(we.x,0.)).x,texture(uWv,x/uG+vec2(0.,we.y)).x-texture(uWv,x/uG-vec2(0.,we.y)).x)/3.;
 // ---- vapour: schlieren, the plate seen through uneven warmth
 float gd=max(D.y,0.); float gm=clamp(D.y/max(D.x,1e-3),0.,1.);
 vec2 tg=vec2(warm(uv+vec2(tw.x*2.,0.))-warm(uv-vec2(tw.x*2.,0.)),warm(uv+vec2(0.,tw.y*2.))-warm(uv-vec2(0.,tw.y*2.)));
 float mG=smoothstep(.04,.3,W.y)*(1.-mL)*(1.-mS); float ionv=clamp(W.w/max(W.x,.05),0.,1.);
 // ---- soft shadow of whatever stands on the plate
 vec4 sh=texture(uDw,uv+vec2(-3.2,4.6)*uDpr/uRes*2.); float shm=smoothstep(.25,.85,sh.x-sh.y);
 vec2 ref=mL*(-gw*13.-wg*9.)*(1.-uMetal)+mG*(-tg*22.);
 vec3 col=plate(x+ref); col*=1.-.17*shm*(1.-mL)*(1.-mS)*(1.-mG*.6);
 // vapour
 { float kn=dot(tg,normalize(vec2(.85,.5)))*11.; kn=kn/(1.+abs(kn)); vec3 g=col*exp(-uVap*(1.2+min(W.y,.85)*3.4)); g*=1.+kn*.55*(1.-ionv); g=mix(g,g*(1.-uVap*3.),clamp(-kn,0.,1.)*.8); col=mix(col,g,mG); }
 // liquid
 if(mL>0.){ float th=smoothstep(.3,.85,W.x-W.y); vec3 n=normalize(vec3(-gw*2.4-wg*.5,.55)); vec3 L=normalize(vec3(-.55,.75,.5));
  vec3 lc;
  if(uMetal>.5){ vec3 r=reflect(vec3(0.,0.,-1.),normalize(vec3(-gw*2.3-wg*1.5+gv.xy*.0012,.55))); float e1=smoothstep(-.25,.95,r.y+r.x*-.25); float hz=smoothstep(-.05,.05,r.y+.12); lc=mix(vec3(.10,.12,.125),vec3(.50,.53,.53),smoothstep(-.9,.1,r.y)); lc=mix(lc,vec3(.86,.885,.87),e1); lc=mix(lc,vec3(.98),smoothstep(.72,.9,r.y-r.x*.35)); lc*=.93+.07*hz; lc*=mix(.62,1.,smoothstep(.42,.75,liqD)); }
  else { lc=col*exp(-uTint*(.5+2.6*th)); { float ca=1./max(.38,1.+wv.z*7.); lc*=mix(1.,min(ca,2.),.5*th); } float g=uFlow*shear*13.; float a=.5*atan(sxy,sxx); float s=sin(2.*(a-uPol)); float vis=(.25+.75*s*s)*smoothstep(15.,130.,g); lc*=1.-vis*lut(g*1.15)*.92;
   float rim=1.-smoothstep(.0,.55,(liqD-.46)*1.6); lc*=mix(vec3(1.),exp(-uTint*2.2)*.66,rim*rim); float el=1.-smoothstep(.2,1.,th); float sp=pow(max(dot(n,L),0.),30.)*el; lc+=vec3(.32)*sp; float bounce=max(dot(n,normalize(vec3(.5,-.8,.35))),0.); lc+=vec3(.16)*pow(bounce,3.)*el; lc*=1.+clamp(curl*.004,-.06,.08); }
  col=mix(col,lc,mL); }
 // crystal
 if(mS>0.){ vec2 nuc=M.zw*.5, d=x-nuc, r=rot(d,-F.z); float g=F.w, g2=fract(g*57.31), g3=fract(g*913.7); float ang=F.z, G, lum=1., gl=0.; float R=length(d);
  float edgeD=0.; vec3 cc; float fz=Fs[bi].x>.6?clamp((.99-M.x)*3.,0.,1.):0.;
  if(uKind==0.){ float a=atan(r.y,r.x), sec=floor(a/1.0471976+.5)*1.0471976; float hd=dot(r,vec2(cos(sec),sin(sec))); 
   float st=hd/5.2+g2; float ter=floor(st), fe=fract(st); float arm=abs(a-sec)/.5235988;
   G=uGam.x*(.62+.80*g)+uGam.y*(.16*fz)+46.*sin(ter*1.7+g3*9.)+hd*1.9*(g2-.35)+38.*cos(3.*(a-sec))*0.;
   float la2=sec+F.z-2.2; lum=1.+.115*cos(la2)+.05*(h1(ter+g*31.)-.5); float seam=line((1.-arm)*R*.52,.34,px); gl=line(min(fe,1.-fe)*5.2,.26,px)*.5+seam*.6; ang+=.10*cos(la2); }
  else if(uKind==1.){ vec2 ar=abs(r); float hd=max(ar.x,ar.y); float sx=ar.x>ar.y?(r.x>0.?0.:2.):(r.y>0.?1.:3.); float W0=3.4+2.6*g2; float st=hd/W0; float ter=floor(st), fe=fract(st); 
   float la2=F.z+sx*1.5707963-2.2; G=uGam.x+uGam.y*(.15+.85*fract(g3+ter*.071+.06*sin(ter)))+60.*fz+22.*fe; 
   float riser=smoothstep(.70,.74,fe); lum=mix(1.+.13*cos(la2),1.-.42*cos(la2)-.08,riser); gl=line(min(fe,1.-fe)*W0,.22,px)*.7+line((max(ar.x,ar.y)-min(ar.x,ar.y))*.7,.3,px)*.5; }
  else if(uKind==2.){ float a=atan(d.y,d.x); float fib=sn(vec3(cos(a)*24.,sin(a)*24.,g*40.+R*.02)); float band=sin(R*.62+fib*.55+g*20.); G=uGam.x*(.72+.5*g)+uGam.y*.30*band+fib*46.; ang=a+fib*.10; lum=1.+.05*band+.05*fib; }
  else { float b=sn(vec3(r.y*.55,r.x*.012,g*60.)), b2=sn(vec3(r.y*1.9,r.x*.03,g*31.)); G=uGam.x*(.7+.6*g)+uGam.y*.5*b+80.*b2+r.x*1.2*(g2-.5); lum=1.+.09*b2+.06*b; gl=smoothstep(.55,.9,b2)*.25; }
  float stress=stressAt(x); G+=stress; float s=sin(2.*(ang-uPol)); s*=s; float vis=uKind==2.?.06+.94*s:.56+.44*s; vis=mix(vis,1.,clamp(stress/900.,0.,.5));
  vec3 tr=1.-vis*lut(max(G,0.));
  vec2 pn=vec2(cos(g*6.283),sin(g*6.283))*.05; vec3 base=PLATE*mix(vec3(1.),exp(-uTint*1.1),1.-uMetal);
  if(uMetal>.5){ cc=mix(vec3(.60,.62,.61),vec3(.93,.93,.90)*tr*1.12,.80); cc*=lum; cc+=.10*max(0.,lum-1.); }
  else { cc=base*mix(vec3(1.),tr,.93)*lum; cc=mix(cc,plate(x+pn*20.)*cc/PLATE,.35); }
  cc*=1.-.26*gl; 
  float ink=texture(uInk,uv).x; cc*=1.-.40*(ink/(ink+.55)); 
  cc*=1.-.62*bound; cc+=.10*smoothstep(.2,.5,bound)*(1.-smoothstep(.5,.8,bound));
  // bevel where the crystal ends
  vec2 gp=vec2(texture(uPh,(x+vec2(.6,0.))/uG).x-texture(uPh,(x-vec2(.6,0.))/uG).x,texture(uPh,(x+vec2(0.,.6))/uG).x-texture(uPh,(x-vec2(0.,.6))/uG).x); float ed=clamp(dot(gp,vec2(.5,-.8)),-1.,1.)*(1.-smoothstep(.8,1.,ph.x));
  cc*=1.+.55*ed; cc*=1.-.35*(1.-smoothstep(.5,.78,sol));
  // glow of a crystal about to let go is only a paling: order leaves before shape does
  float pre=smoothstep(.97,1.08,ph.y); cc=mix(cc,mix(vec3(dot(cc,vec3(.3,.6,.1))),base,.55),pre*.28);
  col=mix(col,cc,mS); }
 vec3 I=texture(uInk,uv).xyz; col*=1.-.55*clamp(I.y,0.,1.)*(1.-mS)*(1.-ionv)*vec3(.9,.8,.75);
 // discharge, printed the way a photographic plate keeps it: light becomes ink
 { float hl=smoothstep(.12,1.7,W.w), dn=I.z; float cor=dn/(dn+1.15); float body=smoothstep(.25,2.6,D.w); vec3 p=col; p=mix(p,p*uHalo,clamp(hl*.75,0.,1.)); p=mix(p,p*uHalo*uHalo*.9,body*.7); p=mix(p,uInkC*.32,clamp(cor*1.18-.06,0.,1.)); col=mix(col,p,smoothstep(.02,.2,W.w)); }
 float gr=hu(uint(gl_FragCoord.x)+uint(gl_FragCoord.y)*8192u)-.5; col*=1.+gr*.022;
 col=max(col,0.); col=mix(12.92*col,1.055*pow(col,vec3(1./2.4))-.055,step(.0031308,col)); o=vec4(col,1.); }`;
