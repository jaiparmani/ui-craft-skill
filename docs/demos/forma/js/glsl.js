// Procedural materials in metres, shared by the live renderer and the path tracer, so both show the same wall.
export const common = /* glsl */`
#define PI 3.14159265
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
vec3 unoct(vec2 e){vec3 n=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y);if(n.y<0.)n.xz=(1.-abs(n.zx))*vec2(n.x>=0.?1.:-1.,n.z>=0.?1.:-1.);return normalize(n);}
uniform sampler2D skyTex; uniform float skyGain,cloudAmt; uniform vec3 groundCol;
vec3 sky(vec3 d){
  float el=asin(clamp(d.y,-1.,1.)); vec2 uv=vec2(atan(d.x,-d.z)/(2.*PI),sqrt(max(el,.0)/(PI*.5))); uv.x=fract(uv.x);
  vec3 c=textureLod(skyTex,uv,0.).rgb*skyGain; if(d.y<0.) c=mix(c,groundCol,smoothstep(0.,.05,-d.y)); return c; }
vec3 skyView(vec3 d){ vec3 c=sky(d); if(cloudAmt>0.&&d.y>0.02){ vec2 q=d.xz/(d.y+.12); float f=smoothstep(.45,.85,fbm(q*vec2(.7,1.5)+3.7)+.25*fbm(q*5.)-.1); c=mix(c,vec3(dot(c,vec3(.33)))*1.9+.02,f*cloudAmt*smoothstep(.02,.22,d.y)); } return c; }

// Brick-like bond. s = unit size with joint. Returns: x 0..1 mask of unit, y random per unit
vec2 bond(vec2 uv,vec2 s,float j,float shift,float jit){ float r=floor(uv.y/s.y); float x=uv.x/s.x+r*shift+h11(r+3.)*jit; vec2 id=vec2(floor(x),r); vec2 f=vec2(fract(x)*s.x,uv.y-r*s.y); vec2 d=min(f,s-f); float m=smoothstep(j*.35,j*.65,min(d.x,d.y)); return vec2(m,h21(id+7.3)); }
// height for bump, metres
float relief(int m,vec2 uv,float px){
  if(m==0){ float b=uv.x/.11, i=floor(b), f=fract(b); float e=min(f,1.-f)*.11; return h11(i+floor(uv.y/2.4)*13.)*.0035+smoothstep(.006,.0,e)*.0016+fbm(vec2(uv.x*90.,uv.y*3.+i))*.0012; }
  if(m==2) return fbm(uv*7.)*.0022+vn(uv*38.)*.0004;
  if(m==3){ vec2 b=bond(uv,vec2(.29,.062),.012,.5,.0); return b.x*.006+b.x*b.y*.0025+vn(uv*70.)*.0012; }
  if(m==10){ vec2 b=bond(uv,vec2(.92,.34),.012,.37,1.); return b.x*.011+fbm(uv*9.+b.y*9.)*.012*b.x; }
  if(m==11){ vec2 b=bond(uv,vec2(.4,.21),.02,.5,.0); return b.x*.008+(fbm(uv*22.)-.5)*.012*b.x; }
  if(m==4||m==5) return fbm(vec2(uv.x*1.2,uv.y*60.))*.0006;
  if(m==9||m==23||m==8) return fbm(uv*6.)*.05+vn(uv*31.)*.012;
  if(m==20) return vn(uv*55.)*.012+vn(uv*25.)*.012;
  if(m==16) return sin(uv.x*900.)*sin(uv.y*900.)*.0002+fbm(uv*4.)*.006;
  if(m==26){ vec2 b=bond(uv,vec2(.6,.3),.006,.5,.0); return b.x*.003+fbm(uv*8.)*.003; }
  return 0.;
}
struct Surf{vec3 alb;float rough;float f0;float thru;vec3 emit;};
Surf surface(int m,vec2 uv,float seed,vec3 p,vec3 n){
  Surf s; s.alb=vec3(.5); s.rough=.9; s.f0=.02; s.thru=0.; s.emit=vec3(0);
  if(m==0){ float b=uv.x/.11,i=floor(b),f=fract(b),lift=floor(uv.y/2.4); float t=h11(i+lift*13.); float e=min(f,1.-f)*.11;
    float st=fbm(vec2(uv.x*1.1,uv.y*.5)+3.), gr=fbm(vec2(uv.x*80.,uv.y*2.5+i*3.));
    s.alb=vec3(.50,.475,.44)*(.80+.17*t+.22*(st-.5)+.20*(gr-.5)); s.alb*=1.-.28*smoothstep(.005,.0,e);
    float ly=abs(fract(uv.y/2.4)-.5)*2.4; s.alb*=1.-.3*smoothstep(1.192,1.198,ly);
    vec2 h=vec2(fract(uv.x/1.32)-.5,fract(uv.y/1.2)-.5)*vec2(1.32,1.2); float r=length(h); s.alb*=1.-.55*smoothstep(.017,.013,r)-.1*smoothstep(.03,.018,r); s.rough=.75; s.f0=.03; }
  else if(m==1){ float c=fbm(uv*.7)+.5*fbm(uv*3.1+9.); vec2 g=abs(fract(uv/vec2(3.6,3.1))-.5)*vec2(3.6,3.1); float j=max(smoothstep(1.7965,1.7985,g.x),smoothstep(1.5465,1.5485,g.y)); s.alb=vec3(.40,.385,.36)*(.78+.34*c)*(1.-.6*j)*(1.-.12*vn(uv*160.)); s.rough=.30+.16*fbm(uv*1.7+4.); s.f0=.045; }
  else if(m==2){ s.alb=vec3(.83,.81,.765)*(.93+.12*fbm(uv*1.3)); s.rough=.95; }
  else if(m==3){ vec2 b=bond(uv,vec2(.29,.062),.012,.5,.0); vec3 k=mix(vec3(.58,.49,.385),vec3(.70,.62,.51),b.y); k=mix(k,vec3(.47,.375,.29),step(.86,fract(b.y*7.7))); k*=.86+.28*vn(uv*vec2(20.,60.)); s.alb=mix(vec3(.66,.63,.58)*(.9+.2*vn(uv*90.)),k,b.x); }
  else if(m==4||m==5){ float g=fbm(vec2(uv.x*.9+seed*40.,uv.y*22.+seed*70.)),r=sin((uv.y*46.+4.*fbm(vec2(uv.x*.7+seed*9.,uv.y*4.)))*3.)*.5+.5; vec3 a=m==4?mix(vec3(.46,.31,.185),vec3(.61,.45,.29),g):mix(vec3(.13,.082,.055),vec3(.235,.15,.095),g); s.alb=a*(.86+.12*r)*(.82+.36*h11(seed*91.+.3)); s.rough=.5; s.f0=.035; }
  else if(m==8||m==23){ float c=fbm(uv*.5)+.4*fbm(uv*5.); s.alb=(m==23?vec3(.60,.52,.40):vec3(.44,.335,.235))*(.62+.5*c); }
  else if(m==9){ float c=fbm(uv*.35),d=fbm(uv*9.); s.alb=mix(vec3(.17,.20,.085),vec3(.40,.36,.19),smoothstep(.3,.75,c*.6+d*.5+seed-.5))*(.6+.7*d); }
  else if(m==10){ vec2 b=bond(uv,vec2(.92,.34),.012,.37,1.); vec3 k=mix(vec3(.30,.30,.295),vec3(.43,.425,.41),b.y)*(.72+.5*fbm(uv*9.+b.y*20.)); k*=.86+.28*vn(uv*240.); s.alb=mix(vec3(.21,.205,.195),k,b.x); s.rough=.8; s.f0=.03; }
  else if(m==11){ vec2 b=bond(uv,vec2(.4,.21),.02,.5,.0); vec3 k=mix(vec3(.42,.155,.075),vec3(.58,.265,.13),b.y)*(.62+.68*fbm(uv*22.)); s.alb=mix(vec3(.50,.40,.31),k,b.x); }
  else if(m==12){ s.alb=vec3(.42,.43,.43)*(.9+.2*fbm(uv*3.)); s.rough=.42; s.f0=.45; }
  else if(m==13){ s.alb=vec3(.05,.052,.055); s.rough=.45; s.f0=.05; }
  else if(m==14){ s.alb=mix(vec3(.115,.15,.075),vec3(.25,.285,.18),h11(seed*77.)); s.thru=.25; s.rough=.6; s.f0=.03; }
  else if(m==24){ s.alb=mix(vec3(.10,.20,.045),vec3(.27,.38,.10),h11(seed*77.)); s.thru=.35; s.rough=.5; s.f0=.04; }
  else if(m==15){ s.alb=vec3(.26,.215,.17)*(.55+.9*fbm(uv*vec2(26.,5.))); }
  else if(m==16){ float k=h11(seed*31.); s.alb=mix(vec3(.72,.67,.58),vec3(.36,.40,.36),step(.72,k))*(.9+.15*fbm(uv*30.)); s.alb=mix(s.alb,vec3(.46,.12,.09),step(.93,k)); }
  else if(m==17){ float i=floor(uv.x/.034+h11(floor(uv.x))*.0),r=h11(i+floor(seed*900.)*5.); float hgt=h11(i*1.7+seed*77.); vec3 a=mix(vec3(.55,.49,.38),vec3(.21,.24,.25),step(.35,r)); a=mix(a,vec3(.36,.10,.075),step(.62,r)); a=mix(a,vec3(.62,.58,.5),step(.74,r)); a=mix(a,vec3(.13,.19,.16),step(.9,r)); float f=fract(uv.x/.034); s.alb=a*(.65+.5*hgt)*smoothstep(.0,.13,min(f,1.-f)); s.rough=.7; }
  else if(m==18){ s.alb=vec3(.9); s.emit=vec3(1.,.62,.31); }
  else if(m==19){ s.alb=seed>.85?vec3(.42,.27,.19):seed<.2&&seed>.09?vec3(.05,.045,.04):mix(vec3(.09,.10,.115),vec3(.50,.43,.34),h11(seed*53.)); }
  else if(m==20){ float c=vn(uv*50.); s.alb=vec3(.52,.48,.42)*(.55+.6*c)*(.85+.3*fbm(uv*.8)); }
  else if(m==21){ float r=fract(uv.x/.2),row=floor(uv.y/.28); s.alb=mix(vec3(.42,.17,.09),vec3(.60,.29,.16),h21(vec2(floor(uv.x/.2),row)))*(.55+.45*sin(r*PI))*(.75+.5*fbm(uv*3.))*(1.-.5*smoothstep(.04,.0,fract(uv.y/.28)*.28)); }
  else if(m==22){ s.alb=vec3(.60); }
  else if(m==25){ float i=floor(uv.x/.012); s.alb=mix(vec3(.62,.07,.05),vec3(.80,.52,.12),step(.6,h11(floor(uv.x/.16)+seed*17.)))*(.7+.4*h11(i)); }
  else if(m==26){ vec2 b=bond(uv,vec2(.6,.3),.006,.5,.0); s.alb=vec3(.17,.18,.185)*(.7+.5*b.y)*(.7+.6*fbm(uv*6.))*mix(.6,1.,b.x); s.rough=.38; s.f0=.05; }
  else if(m==28){ float c=fbm(p.xz*.012),d=fbm(p.xz*.09); s.alb=mix(vec3(.38,.33,.185),vec3(.20,.215,.10),smoothstep(.38,.62,c*.65+d*.35)); s.alb*=.75+.5*vn(p.xz*.7); }
  else if(m==29){ float c=vn(uv*70.),d=vn(uv*33.+4.); s.alb=mix(vec3(.50,.50,.475),vec3(.20,.21,.21),smoothstep(.68,.72,c)); s.alb=mix(s.alb,vec3(.72,.70,.66),smoothstep(.76,.8,d)); s.rough=.3; s.f0=.045; }
  else if(m==40){ s.alb=vec3(.135,.004,.012); } else if(m==41){ s.alb=vec3(.36,.15,.012); } else if(m==42){ s.alb=vec3(.018,.05,.13); }
  else if(m==43){ float h=smoothstep(.36,.40,abs(fract((uv.x+uv.y)*1.6)-.5)); s.alb=mix(vec3(.125,.09,.058),vec3(.07,.05,.033),h); } else if(m==44){ s.alb=vec3(.25,.5,.5); } else if(m==45){ s.alb=vec3(.045,.13,.14); } else if(m==46){ s.alb=vec3(.2,.19,.17); }
  return s; }
vec3 bump(int m,vec2 uv,vec3 n,vec3 t,vec3 b,float px){ if(m>=40) return n; float e=max(.0012,px); float h=relief(m,uv,px),dx=relief(m,uv+vec2(e,0),px)-h,dy=relief(m,uv+vec2(0,e),px)-h; float k=clamp(1.-px*22.,0.,1.); return normalize(n-(t*dx+b*dy)/e*k*.8); }
float wave(vec2 p){ return fbm(p*1.3)*.5+fbm(p*4.1+3.)*.18; }
vec3 waveN(vec2 p,float a){ float e=.03,h=wave(p); return normalize(vec3(-(wave(p+vec2(e,0))-h)/e*a,1.,-(wave(p+vec2(0,e))-h)/e*a)); }
`;
// One developing step for every picture: exposure, white balance, a filmic curve that keeps hue in the highlights.
export const develop = /* glsl */`
vec3 agx(vec3 v){ const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
 v=A*v; v=clamp((log2(max(v,1e-10))+12.47393)/(4.026069+12.47393),0.,1.); vec3 x2=v*v,x4=x2*x2; return 15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232; }
vec3 agxOut(vec3 v){ const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116); return B*v; }
vec3 developed(vec3 c,float ev,vec3 wb){ c=agx(max(c,0.)*ev*wb); c=pow(max(c,0.),vec3(1.38)); float l=dot(c,vec3(.2126,.7152,.0722)); c=max(l+(c-l)*1.12,0.); c=agxOut(c); return clamp(c,0.,1.); }
`;
