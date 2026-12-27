// All offscreen textures are stored y-down, so gl_FragCoord.xy / uScale is a CSS pixel position.
// Colour textures are SRGB8_ALPHA8: sampling and blending happen in linear light.
export const VERT = `#version 300 es
in vec2 a; uniform vec4 uQuad; uniform vec2 uRes; uniform float uFlip;
void main(){ vec2 p = uQuad.xy + a*uQuad.zw; vec2 n = p/uRes*2.-1.; gl_Position = vec4(n.x, n.y*uFlip, 0., 1.); }`;

const HEAD = `#version 300 es
precision highp float; out vec4 o; uniform float uScale;
`;
const COMMON = `
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
float lum(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
`;

// ---------------------------------------------------------------- wallpaper: an engraved coast
export const SCENE = HEAD + COMMON + `
uniform vec2 uRes; uniform vec4 uSun; /* x, y, radius, altitude -1..1 */ uniform float uHor, uTime, uPitch, uHill;
uniform vec3 uPaperA, uPaperB, uSea, uInkSky, uInkFar, uInkMid, uInkNear, uInkSea, uSunC, uGlow;
uniform vec4 uRip[8];
float vnoise(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(hash(vec2(i,1.7)),hash(vec2(i+1.,1.7)),f); }
float vn2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float ridge(float x, float s){ return .56*vnoise(x*1.+s)+.27*vnoise(x*2.3+s*3.)+.12*vnoise(x*5.1+s*7.)+.05*vnoise(x*11.+s*2.); }
// Engraved line: phase f, tone 0..1 is the share of the pitch covered by ink.
float rule(float f, float tone){
  float w = max(fwidth(f), 1e-4); float d = abs(fract(f)-.5);           // 0 on the line
  float cov = clamp((tone*.5-d)/w+.5, 0., 1.) * smoothstep(.0,.06,tone);
  return mix(cov, tone, smoothstep(.45,.9,w));
}
void main(){
  vec2 p = gl_FragCoord.xy/uScale; float H = uHor; float day = smoothstep(-.12,.25,uSun.w);
  vec2 q = p-uSun.xy; float r = length(q); float R = uSun.z;
  // Streamlines around a cylinder: every ruled line in the picture parts around the light.
  float R2 = R*R*2.4; float flow = q.y*(1.-R2/max(r*r,R2)) + uSun.y;
  vec3 c;
  float near = exp(-r/(R*5.));
  if (p.y < H) {
    float k = clamp(p.y/H,0.,1.);
    c = mix(uPaperA,uPaperB,pow(k,1.5)); c = mix(c, uGlow, near*.55);
    float cloud = smoothstep(.46,.66, vn2(vec2(p.x/330.+uTime*.006, p.y/34.))*.7+vn2(vec2(p.x/120.,p.y/15.))*.3);
    float tone = mix(.20,.10,k); tone = mix(tone,.075,near); tone *= 1.-cloud;
    float wob = 1.6*sin(p.x/170.+p.y/60.)+.8*sin(p.x/61.);
    c = mix(c, uInkSky, rule((flow+wob*smoothstep(R*1.5,R*4.,r))/uPitch, tone)*smoothstep(R*1.50,R*1.62,r));
    c = mix(c, uSunC, clamp((R-r)*uScale+.5,0.,1.));
    float ring = abs(r-R*1.22); c = mix(c, uSunC, clamp((.9-ring)*uScale+.5,0.,1.)*.9);
    // Three ranges, each with its own cutting direction.
    for (int i=0;i<3;i++){
      float fi=float(i); float unit = 420.-fi*70.; float s = 3.1+fi*8.37;
      float amp = H*(.40-.10*fi)*uHill; float base = H*(.035-.0*fi);
      float mask = i==0 ? 1. : i==1 ? smoothstep(.15,.6,abs(p.x/uRes.x-.42)*2.) : smoothstep(.34,.95,abs(p.x/uRes.x-.55)*2.);
      float x = p.x/unit; float h = base*mask*1.2 + amp*mask*pow(ridge(x,s),1.6);
      float e=.012; float dh = (pow(ridge(x+e,s),1.6)-pow(ridge(x-e,s),1.6))*amp*mask/(2.*e*unit);
      float y = H-h; float inside = clamp((p.y-y)*uScale/sqrt(1.+dh*dh)+.5,0.,1.);
      if (inside>0. && h>1.) {
        float lit = clamp(.5 + dh*clamp((p.x-uSun.x)/160.,-1.,1.)*.9*day,0.,1.);
        vec3 pap = mix(uPaperB, i==0?uInkFar: i==1?uInkMid:uInkNear, .10+.10*fi);
        vec3 ink = i==0?uInkFar: i==1?uInkMid:uInkNear;
        float depth = (p.y-y);
        float f = i==0 ? (p.x*.35+depth*1.)/ (uPitch*.72) : i==1 ? depth/(uPitch*.8)+.35*sin(p.x/37.) : (depth*1.05-p.x*.45)/(uPitch*.92);
        float t = mix(.78,.22,lit); t *= mix(1.,.55,smoothstep(0.,h,depth)*(1.-.3*fi));
        t = mix(t,.9,1.-smoothstep(0.,1.6,depth));
        vec3 col = mix(pap, ink, rule(f,t));
        c = mix(c,col,inside);
      }
    }
  } else {
    float y = p.y-H; float sp = uPitch*.42; float g=.034;
    float rip=0.;
    for(int i=0;i<8;i++){ vec4 a=uRip[i]; if(a.w>0.){ vec2 v=p-a.xy; v.y*=2.1; float d=length(v); float w=exp(-pow((d-a.z)/46.,2.)); rip+=a.w*w*sin((d-a.z)/9.); } }
    float amp = min(y*.045, 9.);
    float wave = amp*(sin(p.x/ (38.+y*.32) + uTime*.55 + y*.06)*.6 + sin(p.x/(17.+y*.12)-uTime*.4+y*.11)*.32) + rip*min(1.,y/60.);
    float yy = max(flow-H+wave, -20.); yy = mix(y+wave, yy, smoothstep(-.02,-.10,uSun.w));
    float f = log(1.+g*max(yy,0.)/sp)/g;
    float colW = 34.+y*.55; float gl = exp(-pow((p.x-uSun.x+wave*3.)/colW,2.))*smoothstep(-.02,.06,uSun.w);
    float under = exp(-r/(R*6.))*(1.-smoothstep(-.08,.02,uSun.w));
    c = mix(uSea, uGlow, max(gl*.5,under*.75));
    float br = vn2(vec2(p.x/ (26.+y*.3), f*.9+uTime*.05));
    float tone = mix(.30,.46,clamp(y/(uRes.y-H),0.,1.)); tone = mix(tone, .14+.5*br*br, gl); tone=mix(tone,.2,under);
    tone *= .8+.4*br;
    vec3 ink = mix(uInkSea, uSunC, max(gl*step(.52,br)*.9, under*.8));
    float still = 1.-smoothstep(R*1.52,R*1.56,r)*1.; still *= 1.-smoothstep(-.02,.02,uSun.w); c = mix(c, ink, rule(f,tone)*(1.-still));
    float under2 = 1.-smoothstep(-.06,.0,(H-uSun.y)/uRes.y);
    c = mix(c, uSunC, clamp((R-length(q+vec2(wave*.35,0.)))*uScale+.5,0.,1.)*under2);
    c = mix(c, uSunC, clamp((.9-abs(length(q+vec2(wave*.35,0.))-R*1.22))*uScale+.5,0.,1.)*.8*under2);
    c = mix(uInkNear, c, smoothstep(0.,1.3,y));
  }
  o = vec4(c,1.);
}`;

// ---------------------------------------------------------------- utilities
export const COPY = HEAD + `uniform sampler2D uTex; uniform vec2 uTexel; void main(){ o = vec4(texture(uTex, gl_FragCoord.xy*uTexel).rgb,1.); }`;
export const DOWN = HEAD + `uniform sampler2D uTex; uniform vec2 uTexel;  /* uTexel = 1 / source size */
void main(){ vec2 u = gl_FragCoord.xy*2.*uTexel; vec2 d = uTexel;
  vec3 c = texture(uTex,u).rgb*4.; c += texture(uTex,u+d*vec2(-1.,-1.)).rgb+texture(uTex,u+d*vec2(1.,-1.)).rgb+texture(uTex,u+d*vec2(-1.,1.)).rgb+texture(uTex,u+d).rgb;
  o = vec4(c/8.,1.); }`;
export const FINAL = HEAD + COMMON + `uniform sampler2D uTex; uniform vec2 uTexel, uRes;
void main(){ vec2 f = vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y); vec3 c = texture(uTex, f*uTexel).rgb;
  c = mix(c*12.92, 1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055, step(.0031308,c)); o = vec4(c+(hash(gl_FragCoord.xy)-.5)/255., 1.); }`;

// The DOM of a covered window, painted to a canvas, laid into the light so panes above can bend it.
export const INK = HEAD + COMMON + `uniform sampler2D uTex; uniform vec4 uInkRect; uniform vec4 uMask[8]; uniform float uMaskR[8]; uniform int uMasks; uniform float uAlpha;
void main(){ vec2 p = gl_FragCoord.xy/uScale; vec2 u=(p-uInkRect.xy)/uInkRect.zw; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) discard; vec4 t = texture(uTex,u); float a=t.a;
  if(a<.004) discard; vec3 c = pow(t.rgb/a, vec3(2.2));
  for(int i=0;i<uMasks;i++){ vec4 m=uMask[i]; a*=smoothstep(-.5,.5,sdBox(p-m.xy,m.zw,uMaskR[i])); }
  o = vec4(c*a*uAlpha,a*uAlpha); }`;

// ---------------------------------------------------------------- shadow with coloured transmission
// Blend: out = src.rgb + dst * src.a
export const SHADOW = HEAD + COMMON + `
uniform vec4 uRect; uniform float uRad,uLift,uAlpha,uDisp,uSolid,uCaustic; uniform vec3 uLight,uLightC,uTint; uniform float uDark;
vec3 spec(float t){ return clamp(vec3(1.5-abs(4.*t-3.), 1.5-abs(4.*t-2.), 1.5-abs(4.*t-1.)),0.,1.); }
void main(){
  vec2 p = gl_FragCoord.xy/uScale; vec2 away = uRect.xy-uLight.xy; float dist = length(away); away /= max(dist,1.);
  float reach = min(dist/900.,.75)+.18; vec2 off = away*uLift*reach;
  float soft = 5.+uLift*.55;
  float d = sdBox(p-uRect.xy-off, uRect.zw-1., uRad+2.);
  float s = 1.-smoothstep(-soft,soft,d);
  float contact = 1.-smoothstep(0.,7.,sdBox(p-uRect.xy-away*1.5,uRect.zw,uRad));
  // Glass casts a tinted, lighter shadow; the bevel, which throws light aside, casts the dark border.
  float body = mix(.15,.55,uSolid); float edge = (1.-smoothstep(0.,soft*1.2,abs(d+soft*.4)))*.22*(1.-uSolid);
  float k = (s*body+edge+contact*.22)*uAlpha*uDark;
  float mul = 1.-clamp(k,0.,.86);
  // Light bent aside by the far bevel lands just outside the shadow as a spectrum.
  float e = 1.5; vec2 g = vec2(sdBox(p-uRect.xy-off+vec2(e,0),uRect.zw,uRad)-sdBox(p-uRect.xy-off-vec2(e,0),uRect.zw,uRad), sdBox(p-uRect.xy-off+vec2(0,e),uRect.zw,uRad)-sdBox(p-uRect.xy-off-vec2(0,e),uRect.zw,uRad));
  g/=max(length(g),1e-4); vec2 toP = normalize(p-uLight.xy); float facing = pow(max(dot(g,toP),0.),2.2);
  float width = (4.+uLift*.30)*(.5+uDisp*9.); float t = (d+uLift*.06)/width;
  vec3 band = spec(clamp(1.-t,0.,1.))*smoothstep(0.,.12,t)*(1.-smoothstep(.75,1.,t));
  float core = exp(-pow((d+uLift*.16)/(1.6+uLift*.09),2.));
  vec3 add = (band*.30+core*.26*vec3(1.))*facing*uLightC*uCaustic*(1.-uSolid)*uAlpha;
  add += s*uTint*.02*(1.-uSolid)*uAlpha*uDark;
  o = vec4(add,mul);
}`;

// ---------------------------------------------------------------- the glass
export const GLASS = HEAD + COMMON + `
uniform sampler2D uB,uP1,uP2,uP3,uP4; uniform vec2 uTexel;
uniform vec4 uRect; uniform float uRad,uBevel,uDepth,uRound,uGap,uMag;
uniform float uIor,uDisp,uFrost,uSolid,uAlpha,uPress,uLens; uniform int uSamples;
uniform vec4 uEtch; uniform float uEtchR; uniform vec4 uHole; uniform float uHoleR;
uniform vec4 uClip; uniform vec3 uLight,uLightC,uSky,uGround,uSurf,uAbsorb,uEtchTint; uniform vec2 uBand; uniform float uEtchA, uMilk;

vec3 bic(sampler2D s, vec2 uv, float lv){ vec2 h = uTexel*exp2(lv)*.75;   // 4-tap tent hides the bilinear grid
  return .25*(texture(s,uv+vec2(-h.x,-h.y)).rgb+texture(s,uv+vec2(h.x,-h.y)).rgb+texture(s,uv+vec2(-h.x,h.y)).rgb+texture(s,uv+h).rgb); }
vec3 blurAt(vec2 p, float px){ vec2 uv = p*uScale*uTexel; float l = log2(max(px*uScale*.72,1.));
  if(l<=0.02) return texture(uB,uv).rgb;
  if(l<1.) return mix(texture(uB,uv).rgb,bic(uP1,uv,1.),l);
  if(l<2.) return mix(bic(uP1,uv,1.),bic(uP2,uv,2.),l-1.);
  if(l<3.) return mix(bic(uP2,uv,2.),bic(uP3,uv,3.),l-2.);
  return mix(bic(uP3,uv,3.),bic(uP4,uv,4.),min(l-3.,1.)); }
vec3 spectral(float t){ return max(vec3(1.-abs(t-1.)*2.2, 1.-abs(t-.5)*2.2, 1.-abs(t)*2.2),0.); }
vec3 env(vec3 r, vec3 L){ float up = clamp(-r.y*.5+.5,0.,1.); vec3 c = mix(uGround,uSky,smoothstep(.2,.8,up));
  // a tall soft window opposite the light keeps the far bevels alive
  float win = smoothstep(.55,.8,dot(r,normalize(vec3(-L.x,-L.y*.4-.35,.55)))); return c+win*uSky*.55; }
// slope of the surface at depth s from the edge: a cut facet, or a rolled edge, or anything between
float slopeAt(float s){ float t = s/uBevel; if(t>=1.) return 0.;
  float cut = (1.-smoothstep(.90,1.,t))*1.12; float roll = min((1.-t)/sqrt(max(1.-(1.-t)*(1.-t),.02)),3.2)*.78;
  float lip = (1.-smoothstep(0.,1.6,s))*1.5;
  return uDepth/uBevel*(mix(cut,roll,uRound)+lip); }
float heightAt(float s){ float t = clamp(s/uBevel,0.,1.); return uDepth*mix(t,sqrt(max(1.-(1.-t)*(1.-t),0.)),uRound); }

void main(){
  vec2 p = gl_FragCoord.xy/uScale; vec2 c = p-uRect.xy; vec2 b = uRect.zw;
  if(p.x<uClip.x||p.y<uClip.y||p.x>uClip.z||p.y>uClip.w) discard;
  float d = sdBox(c,b,uRad); float cov = clamp(.5-d*uScale,0.,1.)*uAlpha; if(cov<=0.) discard;
  float s = max(-d,0.);
  float e = .75; vec2 g = vec2(sdBox(c+vec2(e,0),b,uRad)-sdBox(c-vec2(e,0),b,uRad), sdBox(c+vec2(0,e),b,uRad)-sdBox(c-vec2(0,e),b,uRad)); g /= max(length(g),1e-4);
  float sl = slopeAt(s), h = heightAt(s);
  vec2 flatShift = -c*uMag*(1.-1./uIor);
  vec3 N; float gap = uGap;
  if(uLens>0.){ // a dome: spherical cap over the whole disc
    float R = min(b.x,b.y); float rr = min(length(c)/R,.995); float k = .78*uLens; vec2 dir = c/max(length(c),1e-3);
    sl = k*rr/sqrt(max(1.-k*k*rr*rr,.05)); float lip = smoothstep(.93,1.,rr); sl += lip*1.6; g = dir; h = uDepth*sqrt(max(1.-rr*rr*.9,0.)); flatShift = vec2(0.); }
  N = normalize(vec3(g*sl,1.));
  vec3 I = normalize(vec3(c/1500.,-1.));

  // Two surfaces per wavelength: in through the cut face, out through the flat back.
  vec3 through = vec3(0.), wsum = vec3(0.); float tir=0.;
  float jitter = hash(gl_FragCoord.xy)-.5;
  vec3 q1 = refract(I,N,1./uIor); vec3 q2 = refract(q1,vec3(0,0,1),uIor); if(dot(q2,q2)<.01) q2=vec3(q1.xy,-.3);
  vec2 at = p+q1.xy/max(-q1.z,.05)*h+q2.xy/max(-q2.z,.12)*gap; float mini = max(length(dFdx(at)),length(dFdy(at)))*uScale; mini = clamp((mini-1.)*.45,0.,5.)/uScale;
  for(int i=0;i<uSamples;i++){
    float t = (float(i)+.5)/float(uSamples); vec3 w = spectral(t);
    float n = uIor + (.5-t)*2.*uDisp + jitter*uDisp*.3;
    vec3 r1 = refract(I,N,1./max(n,1.001)); vec2 off = r1.xy/max(-r1.z,.05)*h;
    vec3 r2 = refract(r1,vec3(0,0,1),n);
    if(dot(r2,r2)<.01){ tir+=1.; r2 = vec3(normalize(r1.xy+1e-5)*.98,-.2); }
    off += clamp(r2.xy/max(-r2.z,.12),-3.,3.)*gap;
    float L2 = length(off); off *= min(1., 170./max(L2,1.));
    vec3 smp = blurAt(p+off+flatShift, mini);
    through += smp*w; wsum += w;
  }
  through /= max(wsum,vec3(1e-3)); tir/=float(uSamples);
  float path = (h*.35 + sl*uBevel*1.5 + tir*30.)/22.; if(uLens>0.) path*=.35;
  through *= exp(-uAbsorb*path);

  // Etched zone: ground glass. Blur, then hold luminance inside a band so ink always reads.
  float ed = sdBox(p-uEtch.xy,uEtch.zw,uEtchR); float etch = clamp(.5-ed*uScale,0.,1.)*uEtchA;
  if(uHole.z>0.){ float hd = sdBox(p-uHole.xy,uHole.zw,uHoleR); etch *= clamp(.5+hd*uScale,0.,1.); ed = max(ed,-hd); }
  vec3 col = through;
  if(etch>0.){
    vec2 grain = (vec2(hash(gl_FragCoord.xy),hash(gl_FragCoord.yx+7.))-.5)*uFrost*.35;
    vec3 f = blurAt(p+flatShift+grain, max(uFrost,3.)); f = mix(f,uEtchTint,uMilk);
    float Y = lum(f); float Yt = mix(uBand.x,uBand.y,smoothstep(0.,1.,Y));
    vec3 chroma = clamp(f/max(Y,.004),0.,3.); f = mix(vec3(1.),chroma,.9)*Yt; float m = max(f.r,max(f.g,f.b)); if(m>1.) f = mix(vec3(Yt),f,(1.-Yt)/max(m-Yt,1e-3));
    f *= Yt/max(lum(f),1e-4); f = min(f,vec3(1.));
    f *= 1.+(hash(floor(gl_FragCoord.xy))-.5)*.035;
    col = mix(col,f,etch);
  }
  // Light
  vec3 L = normalize(vec3(uLight.xy-p, uLight.z)); vec3 V = vec3(0,0,1);
  float F0 = pow((uIor-1.)/(uIor+1.),2.); float ct = clamp(N.z,0.,1.); float F = F0+(1.-F0)*pow(1.-ct,4.);
  vec3 Rf = reflect(-V,N); float rl = max(dot(Rf,L),0.);
  float inB = 1.-smoothstep(uBevel*.9,uBevel*1.02,s); if(uLens>0.) inB=1.;
  vec3 refl = env(Rf,L)*F*(1.-etch*.8);
  vec3 sp = uLightC*(pow(rl,90.)*2.6+pow(rl,14.)*.20)*(F*3.+.25);
  float face = dot(g,normalize(uLight.xy-p));
  float far = max(-face,0.), nearF = max(face,0.);
  // Light that entered through the pane leaves through the far bevel.
  float rrL = uLens>0. ? pow(min(length(c)/min(b.x,b.y),1.),5.) : 1.; vec3 glow = uLightC*pow(far,2.)*inB*(.05+.13*smoothstep(uBevel,0.,s))*rrL;
  col = col*(1.-F*inB*.8)+refl*mix(.35,1.,inB)+sp*mix(.25,1.,inB)+glow;
  col *= 1.-.16*inB*pow(1.-abs(face),2.)*(1.-uLens);
  if(uLens<=0.){
    float px = 1./uScale; float w1 = max(px,1.);
    float rim = 1.-smoothstep(w1*.6,w1*1.5,abs(s-w1*.7)); col = mix(col, col*.55+uLightC*(.10+.95*pow(nearF,1.5)+.45*pow(far,3.)), rim*.85);
    float cr = 1.-smoothstep(w1*.4,w1*1.2,abs(s-uBevel)); col = mix(col, uLightC*(.55+.45*far)+col*.4, cr*(1.-uRound)*(.16+.5*pow(far,1.5)+.22*pow(nearF,2.)));
    float cr2 = 1.-smoothstep(w1*.4,w1*1.2,abs(s-uBevel-w1*1.3)); col *= 1.-cr2*(1.-uRound)*.20*(.3+nearF);
  } else { float R=min(b.x,b.y); float rim = smoothstep(R-2.2,R-.6,length(c)); col = mix(col,col*.35+uLightC*(.12+.8*pow(nearF,1.5)+.6*pow(far,3.)),rim*.9); }
  if(uEtchA>0.){ float el = 1.-smoothstep(.5,1.3,abs(ed+.2)); col = mix(col, col*.8+uLightC*.35, el*.35*uEtchA); }
  col += uPress*uLightC*.12*(1.-etch*.6);
  // Solid: a designed opaque surface with the same milled edge.
  vec3 sN = uSurf*(1.+inB*(nearF*.28-far*.30))+uLightC*.10*pow(rl,14.)*inB;
  if(etch>0.) sN = mix(sN, uSurf, etch);
  col = mix(col,sN,uSolid);
  o = vec4(col*cov,cov);
}`;
