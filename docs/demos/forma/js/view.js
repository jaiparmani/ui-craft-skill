// The live model. One geometry, one set of materials, one sun. Moves by raster, then settles by path tracing when it can.
import * as THREE from 'three';
import { triangles, slice, cutRank, M, dot } from './solid.js';
import { common, develop } from './glsl.js';
import { light, pageSolid, buildings, PAGE } from './scene.js';
import { PathTracer } from './pt.js';

const vert = /* glsl */`
in vec2 tuv; in vec2 attr; out vec3 vP; out vec3 vN; out vec2 vU; flat out vec2 vA; uniform mat4 vp;
void main(){ vP=position; vN=normal; vU=tuv; vA=attr; gl_Position=vp*vec4(position,1.); }`;
const frag = /* glsl */`
precision highp float; precision highp sampler3D; precision highp sampler2DShadow;
in vec3 vP; in vec3 vN; in vec2 vU; flat in vec2 vA; layout(location=0) out vec4 o;
uniform vec3 eye,sunDir,sunCol,page,wb,volMin,volSize,ambUp,ambLow,hazeCol; uniform float ev,pageRef,volA,volB,volMix,volOn,world,haze,soft,lampOn; uniform vec4 cut; uniform mat4 sunVP; uniform sampler2DShadow sunMap; uniform sampler3D vA3,vB3; uniform vec3 volN; uniform int glassPass; uniform vec4 lamps[10]; uniform int nLamp; uniform float cutCap;
${common} ${develop}
vec3 cell(sampler3D t,vec3 q,float f){ float x=clamp(q.x,.5/volN.x,1.-.5/volN.x); vec3 c=texture(t,vec3((f+x)/6.,q.y,q.z)).rgb; return c*c; }
vec3 amb6(vec3 q,vec3 n){ vec3 w=n*n; float fx=n.x>0.?0.:1.,fy=n.y>0.?2.:3.,fz=n.z>0.?4.:5.; vec3 a=cell(vA3,q,fx)*w.x+cell(vA3,q,fy)*w.y+cell(vA3,q,fz)*w.z; vec3 b=cell(vB3,q,fx)*w.x+cell(vB3,q,fy)*w.y+cell(vB3,q,fz)*w.z; return mix(a*volA,b*volB,volMix); }
vec3 open(vec3 n){ return mix(ambLow,ambUp,n.y*.5+.5)*mix(.75,1.,abs(n.y)); }
vec3 ambient(vec3 p,vec3 n){ vec3 q=(p+n*.42-volMin)/volSize; vec3 d=max(abs(q-.5)-.5,0.)*volSize; float inside=exp(-dot(d,d)*4.)*volOn; vec3 a=open(n); if(inside>.01) a=mix(a,amb6(clamp(q,0.,1.),n),inside); if(cut.w<1e5){ float k=cut.w-dot(cut.xyz,p); a+=open(normalize(n+cut.xyz*.6))*.55*exp(-max(k,0.)*.42)*(.5+.5*dot(n,cut.xyz)); } return a; }
float shade(vec3 p,vec3 n){ vec4 s=sunVP*vec4(p+n*.02,1.); vec3 c=s.xyz*.5+.5; if(any(lessThan(c,vec3(0)))||any(greaterThan(c,vec3(1)))) return 1.; float r=h21(gl_FragCoord.xy)*6.283,s0=0.; for(int i=0;i<8;i++){ float a=r+float(i)*2.4,d=sqrt((float(i)+.5)/8.)*soft; s0+=texture(sunMap,vec3(c.xy+vec2(cos(a),sin(a))*d,c.z-.00035)); } return s0/8.; }
void main(){
  int m=int(vA.x+.5); bool cap=m>=40; if(!cap&&dot(cut.xyz,vP)>cut.w) discard;
  vec3 g=normalize(cross(dFdx(vP),dFdy(vP))),V=normalize(eye-vP),n=normalize(vN); if(!cap&&dot(n,V)<0.&&dot(g,V)*dot(g,n)<0.) n=-n;
  float dist=length(eye-vP),px=length(fwidth(vU));
  if(m==6){ float F=.043+.957*pow(1.-abs(dot(n,V)),5.); F=2.*F/(1.+F); vec3 r=reflect(-V,n); o=vec4(developed(mix(sky(r),ambient(vP,n),.35),ev,wb),clamp(F,.03,1.)); return; }
  if(m==7||m==27){ if(n.y<.5) discard; vec3 w=waveN(vP.xz*(m==27?.35:1.6),m==27?.16/(1.+dist*.004):.016); float F=.02+.98*pow(1.-max(dot(w,V),0.),5.); vec3 r=reflect(-V,w); r.y=abs(r.y); vec3 c=mix(sky(r),ambient(vP,normalize(vec3(r.x,.1,r.z))),m==27?0.:.6); vec3 deep=m==27?vec3(.018,.05,.055)*(sunCol*max(sunDir.y,0.)*.32+ambUp*2.):vec3(.10,.19,.18)*ambient(vP,vec3(0,1,0)); o=vec4(developed(mix(deep,c,F),ev,wb),m==27?1.:mix(.55,1.,F)); return; }
  Surf s=surface(m,vU,vA.y,vP,n);
  if(m==14||m==24||m==9||m==25) { if(dot(n,V)<0.) n=-n; } else if(m<40&&px<.02){ vec3 dx=dFdx(vP),dy=dFdy(vP); vec2 ux=dFdx(vU),uy=dFdy(vU); float det=ux.x*uy.y-ux.y*uy.x; if(abs(det)>1e-12){ vec3 t=normalize((dx*uy.y-dy*ux.y)/det),b=normalize((dy*ux.x-dx*uy.x)/det); n=bump(m,vU,n,t,b,px); } }
  float nl=dot(n,sunDir),sh=0.; if(nl>0.||s.thru>0.) sh=shade(vP,cap?cut.xyz:normalize(vN)*sign(dot(vN,n)));
  vec3 A=ambient(vP,n),c=s.alb*(1.-s.thru*.5)*(sunCol*max(nl,0.)*sh/PI+A); if(s.thru>0.) c+=s.alb*vec3(1.05,1.15,.6)*s.thru/PI*sunCol*max(-nl,0.)*sh;
  vec3 h=normalize(sunDir+V); float a=max(s.rough*s.rough,.03),a2=a*a,nh=max(dot(n,h),0.),dd=nh*nh*(a2-1.)+1.; float F=s.f0+(1.-s.f0)*pow(1.-max(dot(n,V),0.),5.)*(1.-s.rough); vec3 r=reflect(-V,n);
  if(m!=22&&!cap){ c+=(m==12?s.alb:vec3(1))*(s.f0*a2/(PI*dd*dd)*.25/max(.2,dot(n,V))*max(nl,0.)*sh*sunCol+F*ambient(vP+r*.6,r)*(m==12?1.:.8)); }
  for(int i=0;i<nLamp;i++){ vec3 l=lamps[i].xyz-vP; float d2=dot(l,l); c+=s.alb*vec3(1.,.62,.31)*lampOn*lamps[i].w*lamps[i].w/max(d2,.05)*max(dot(n,l)/sqrt(d2),0.); }
  if(m==18) c+=s.emit*lampOn*4.;
  if(haze>0.) c=mix(c,hazeCol,(1.-exp(-dist*haze))*world);
  if(m==22){ float k=dot(c,vec3(.3333))/pageRef; o=vec4(page*mix(vec3(.16,.20,.24),vec3(1),clamp(pow(k,.62),0.,1.)),1.); return; }
  o=vec4(developed(c,ev,wb),1.); }`;
const skyV = /* glsl */`out vec2 q; void main(){ q=position.xy; gl_Position=vec4(position.xy,.99999,1.); }`;
const skyF = /* glsl */`precision highp float; in vec2 q; layout(location=0) out vec4 o; uniform vec3 X,Y,Z,wb,page; uniform vec2 tanF,shift; uniform float ev,world; ${common} ${develop} void main(){ vec2 s=(q+shift)*tanF; vec3 d=normalize(X*s.x+Y*s.y-Z); o=vec4(mix(page,developed(skyView(d),ev,wb),world),1.); }`;
const depthF = /* glsl */`precision highp float; in vec3 vP; in vec3 vN; in vec2 vU; flat in vec2 vA; uniform vec4 cut; void main(){ if(dot(cut.xyz,vP)>cut.w+.0005) discard; }`;

const lerp = (a, b, t) => a + (b - a) * t, L3 = (a, b, t) => a.map((q, i) => lerp(q, b[i], t)), ease = (t) => t * t * t * (t * (6 * t - 15) + 10);
export const software = () => { try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return 'none'; const e = g.getExtension('WEBGL_debug_renderer_info'), n = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; g.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|software/i.test(n) ? 'soft' : 'ok'; } catch { return 'none'; } };

export class Stage {
  constructor(host, { base = '', onChange = () => {}, onLost = () => {}, reduced = false, small = false }) {
    this.host = host; this.base = base; this.onChange = onChange; this.reduced = reduced; this.small = small; this.dirty = true; this.on = true; this.cost = 16;
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.sortObjects = true; r.debug.checkShaderErrors = true;
    this.maxDpr = Math.min(small ? 1.75 : 2, devicePixelRatio || 1); this.dpr = Math.min(this.maxDpr, 1.5); host.append(r.domElement); r.domElement.setAttribute('aria-hidden', 'true');
    r.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.on = false; onLost(true); }); r.domElement.addEventListener('webglcontextrestored', () => { this.on = true; this.pt = null; this.settled = false; this.shadowDirty = true; this.dirty = true; onLost(false); });
    const f = (x) => ({ value: x }), v = () => new THREE.Vector3(), one = new THREE.Data3DTexture(new Uint8Array([60, 60, 60, 255]), 1, 1, 1); one.needsUpdate = true; this.blank = one;
    const n = this.shadowN = small ? 1536 : 3072; this.sunRT = new THREE.WebGLRenderTarget(n, n, { depthTexture: new THREE.DepthTexture(n, n, THREE.UnsignedIntType) }); const dt = this.sunRT.depthTexture; dt.compareFunction = THREE.LessEqualCompare; dt.magFilter = dt.minFilter = THREE.LinearFilter;
    this.u = { vp: f(new THREE.Matrix4()), eye: f(v()), sunDir: f(v()), sunCol: f(v()), page: f(v().set(...PAGE)), wb: f(v().set(1, 1, 1)), volMin: f(v()), volSize: f(v()), volN: f(v()), ambUp: f(v()), ambLow: f(v()), hazeCol: f(v()), ev: f(1), pageRef: f(1), volA: f(1), volB: f(1), volMix: f(0), volOn: f(0), world: f(1), haze: f(0), soft: f(0.0006), lampOn: f(0), cut: f(new THREE.Vector4(0, 0, 0, 1e6)), sunVP: f(new THREE.Matrix4()), sunMap: f(dt), vA3: f(one), vB3: f(one), glassPass: f(0), lamps: f(Array.from({ length: 10 }, () => new THREE.Vector4())), nLamp: f(0), cutCap: f(1), skyTex: f(null), skyGain: f(1), cloudAmt: f(0), groundCol: f(v()), X: f(v()), Y: f(v()), Z: f(v()), tanF: f(new THREE.Vector2()), shift: f(new THREE.Vector2()) };
    const mk = (o) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: frag, uniforms: this.u, side: THREE.DoubleSide, ...o });
    this.mat = mk({}); this.clear = mk({ transparent: true, depthWrite: false }); this.capMat = mk({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    this.dMat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: depthF, uniforms: { ...this.u, vp: this.u.sunVP }, side: THREE.DoubleSide, colorWrite: false });
    this.skyMesh = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: skyV, fragmentShader: skyF, uniforms: this.u, depthWrite: false })); this.skyMesh.frustumCulled = false; this.skyMesh.renderOrder = -1;
    this.scene = new THREE.Scene(); this.cam = new THREE.Camera(); this.vols = new Map(); this.s = null;
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.loop = this.loop.bind(this);
    this.vis = () => { this.on = !document.hidden; this.wake(); }; document.addEventListener('visibilitychange', this.vis);
  }
  geo(T) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(T.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(T.nrm, 3)); g.setAttribute('tuv', new THREE.BufferAttribute(T.uv, 2)); const a = new Float32Array(T.count * 6); for (let i = 0; i < T.count; i++) for (let k = 0; k < 3; k++) { a[i * 6 + k * 2] = T.attr[i * 2]; a[i * 6 + k * 2 + 1] = T.attr[i * 2 + 1]; } g.setAttribute('attr', new THREE.BufferAttribute(a, 2)); return g; }
  mesh(T, m) { const q = new THREE.Mesh(this.geo(T), m); q.frustumCulled = false; this.scene.add(q); return q; }
  async load(id) {
    const B = await buildings[id](); this.B = B; this.id = id; for (const m of [...this.scene.children]) { m.geometry.dispose(); this.scene.remove(m); }
    this.scene.add(this.skyMesh); this.skyMesh.geometry = this.skyMesh.geometry.clone(); await new Promise((r) => setTimeout(r)); const Z = this.Z = B.build(); await new Promise((r) => setTimeout(r));
    const clear = (s) => s.m === M.glass || s.m === M.water || s.m === M.sea, still = Z.solids.filter((s) => !s.at && !clear(s));
    this.main = this.mesh(triangles(still), this.mat); this.people = Z.solids.filter((s) => s.at).reduce((m, s) => { const k = s.at.join(); (m.get(k) || m.set(k, []).get(k)).push(s); return m; }, new Map());
    this.people = [...this.people.values()].map((l) => { const q = this.mesh(triangles(l), this.mat); q.userData.at = l[0].at; return q; });
    await new Promise((r) => setTimeout(r)); this.env = Z.env.filter((s) => !(this.small && s.tuft)); this.envMesh = this.mesh(triangles(this.env.filter((s) => !clear(s))), this.mat); this.pageMesh = this.mesh(triangles([pageSolid(B)]), this.mat);
    this.glass = this.mesh(triangles(Z.solids.filter(clear)), this.clear); this.glass.renderOrder = 5; const sea = Z.env.filter(clear); this.sea = sea.length ? this.mesh(triangles(sea), this.mat) : null;
    this.caps = new THREE.Mesh(new THREE.BufferGeometry(), this.capMat); this.caps.frustumCulled = false; this.scene.add(this.caps); this.cutters = Z.solids.filter((s) => !s.tri && !s.nocut);
    const la = Z.lamps.slice(0, 10); this.u.nLamp.value = la.length; la.forEach((l, i) => this.u.lamps.value[i].set(...l));
    const V = B.volume; this.N = [0, 1, 2].map((k) => Math.round((V.max[k] - V.min[k]) / V.step[k])); this.u.volMin.value.set(...V.min); this.u.volSize.value.set(...this.N.map((n, k) => n * V.step[k])); this.u.volN.value.set(...this.N); this.pt?.dispose(); this.pt = null; this.ptKey = null;
  }
  async volume(h) {
    if (this.vols.has(this.id + h)) return this.vols.get(this.id + h); const p = (async () => {
      const im = await createImageBitmap(await (await fetch(`${this.base}assets/${this.id}/light-${h}.webp`)).blob(), { colorSpaceConversion: 'none' }), [nx, ny, nz] = this.N, W = nx * 6, c = new OffscreenCanvas(W, ny * nz), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, W, ny * nz).data, out = new Uint8Array(W * ny * nz * 4);
      for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) out.set(d.subarray((y * nz + z) * W * 4, (y * nz + z + 1) * W * 4), (z * ny + y) * W * 4);
      const t = new THREE.Data3DTexture(out, W, ny, nz); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; })(); this.vols.set(this.id + h, p); return p;
  }
  setHour(h) {
    const B = this.B, H = B.hours, u = this.u; this.hour = h = Math.max(H[0], Math.min(H.at(-1), h)); const L = this.L = light(B, h); u.skyTex.value?.dispose(); u.skyTex.value = L.tex; u.sunDir.value.set(...L.dir); u.sunCol.value.set(...L.sun); u.groundCol.value.set(...L.ground); u.ambUp.value.set(...L.amb); u.ambLow.value.set(...L.ground); u.pageRef.value = L.page; u.cloudAmt.value = B.clouds || 0;
    { const q = L.tex.image, m = [0, 0, 0]; for (let i = 0; i < q.width; i++) for (let c = 0; c < 3; c++) m[c] += q.data[(5 * q.width + i) * 4 + c] / q.width; u.hazeCol.value.set(...m); }
    let i = 0; while (i < H.length - 2 && h > H[i + 1]) i++; const a = H[i], b = H[i + 1], tick = this.tick = (this.tick || 0) + 1, gain = (q) => light(B, q).up.reduce((x, y) => x + y) / 3 * 1.3;
    Promise.all([this.volume(a), this.volume(b)]).then(([x, y]) => { if (tick !== this.tick) return; u.vA3.value = x; u.vB3.value = y; (this.g ??= {})[this.id + a] ??= gain(a); this.g[this.id + b] ??= gain(b); u.volA.value = this.g[this.id + a]; u.volB.value = this.g[this.id + b]; u.volMix.value = (h - a) / (b - a); u.volOn.value = 1; this.touch(); }).catch(() => {});
    const b0 = B.block, c = new THREE.Vector3((b0.x0 + b0.x1) / 2, 2, (b0.z0 + b0.z1) / 2), R = Math.hypot(b0.x1 - b0.x0, b0.z1 - b0.z0) / 2 + 5, cam = new THREE.OrthographicCamera(-R, R, R, -R, 1, R * 4 + 60); cam.position.copy(c).addScaledVector(u.sunDir.value, R * 2 + 30); cam.lookAt(c); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); u.sunVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); u.soft.value = 0.02 / R; this.shadowDirty = true; this.touch();
  }
  setCut(c) { // {axis,keep,at} or null
    const u = this.u; this.cut = c; if (!c) { u.cut.value.set(0, 0, 0, 1e6); this.caps.visible = false; } else {
      const n = c.axis === 'x' ? [-c.keep, 0, 0] : c.axis === 'z' ? [0, 0, -c.keep] : [0, 1, 0], d = dot(n, [c.at, c.at, c.at]); u.cut.value.set(...n, d); this.caps.visible = true;
      const P = [], N = [], U = [], A = []; for (const q of slice(this.cutters, n, d)) { const k = 0.0008 * (1 + (cutRank[q.m] || 0)), p = q.poly.map((v) => v.map((x, i) => x + n[i] * k)); for (let i = 1; i < p.length - 1; i++) for (const v of [p[0], p[i], p[i + 1]]) { P.push(...v); N.push(...n); U.push(c.axis === 'x' ? v[2] : v[0], c.axis === 'y' ? v[2] : v[1]); A.push(q.m, 0.5); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('tuv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('attr', new THREE.Float32BufferAttribute(A, 2)); this.caps.geometry.dispose(); this.caps.geometry = g;
    }
    for (const p of this.people) p.visible = !c || dot(p.userData.at, u.cut.value.toArray().slice(0, 3)) <= u.cut.value.w; this.shadowDirty = true; this.touch();
  }
  // State of the view: pos, yaw, pitch, fov, shift (lens shift keeps verticals upright), ev, world 0 (on the board) .. 1 (in the landscape)
  pose(s) { this.s = { ...this.s, ...s }; this.touch(); }
  static from(o) { const d = o.look.map((q, i) => q - o.pos[i]), h = Math.hypot(d[0], d[2]), yaw = Math.atan2(d[0], -d[2]), t = Math.tan(o.fov * Math.PI / 360), lv = o.level !== false; return { pos: [...o.pos], yaw, pitch: lv ? 0 : Math.atan2(d[1], h), fov: o.fov, shift: lv ? d[1] / h / t : 0, ev: o.ev ?? 1, world: o.board ? 0 : 1, lamps: o.lamps || 0 }; }
  camera() {
    const s = this.s, u = this.u, cp = Math.cos(s.pitch), z = [-Math.sin(s.yaw) * cp, -Math.sin(s.pitch), Math.cos(s.yaw) * cp], x = [Math.cos(s.yaw), 0, Math.sin(s.yaw)], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const asp = this.w / this.h, base = s.asp || 1.6; const t0 = Math.tan(s.fov * Math.PI / 360), wide = asp > base ? base / asp : 1, tall = asp > base ? lerp(1, Math.max(wide, 0.72), s.world) : lerp(base / asp, Math.min(1.5, (base / asp) ** 0.45), s.world), t = t0 * lerp(wide, tall, s.open ?? 1), sh = s.shift * t0 / t; const far = 4000, dist = Math.hypot(...s.pos), near = s.pos[1] > 16 && s.pitch < -1 ? (s.pos[1] - 15) * 0.8 : s.world > 0.5 || dist < 14 ? 0.08 : dist * 0.05;
    u.eye.value.set(...s.pos); u.X.value.set(...x); u.Y.value.set(...y); u.Z.value.set(...z); u.tanF.value.set(t * asp, t); u.shift.value.set(s.sx || 0, sh); u.ev.value = s.ev; u.world.value = s.world; u.haze.value = s.world * (this.B.hazeK ?? 0.0006); u.lampOn.value = s.lamps || 0;
    const V = new THREE.Matrix4().set(...x, -dot(x, s.pos), ...y, -dot(y, s.pos), ...z, -dot(z, s.pos), 0, 0, 0, 1), k = 1 / t; const P = new THREE.Matrix4().set(k / asp, 0, s.sx || 0, 0, 0, k, sh, 0, 0, 0, -(far + near) / (far - near), -2 * far * near / (far - near), 0, 0, -1, 0); u.vp.value.multiplyMatrices(P, V); const w = s.world > 0.02; this.envMesh.visible = w; if (this.sea) this.sea.visible = w; this.pageMesh.visible = s.world < 0.98;
  }
  project(p) { const v = new THREE.Vector4(...p, 1).applyMatrix4(this.u.vp.value); return v.w <= 0 ? null : [(v.x / v.w * 0.5 + 0.5) * this.w, (0.5 - v.y / v.w * 0.5) * this.h]; }
  resize() { const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h); this.touch(); }
  touch() { this.dirty = true; this.settled = false; this.last = performance.now(); if (this.pt) this.pt.reset(); this.wake(); }
  wake() { if (!this.raf && this.on && !this.dead) this.raf = requestAnimationFrame(this.loop); }
  fly(keys, ms, step) { // keys: list of partial states; the view passes through all of them
    this.stop(); if (this.reduced) { this.pose(keys.at(-1)); step?.(1); return Promise.resolve(true); }
    const K = [this.s, ...keys], n = K.length - 1; for (let i = 1; i <= n; i++) { let d = K[i].yaw - K[i - 1].yaw; d = ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; K[i] = { ...K[i], yaw: K[i - 1].yaw + d }; }
    const len = [0]; for (let i = 1; i <= n; i++) len.push(len[i - 1] + Math.hypot(...K[i].pos.map((q, k) => q - K[i - 1].pos[k])) + 2 * Math.abs(K[i].yaw - K[i - 1].yaw) + 0.5); const tot = len[n];
    return new Promise((done) => { this.tour = { t0: performance.now(), ms, done, at: (t) => { step?.(t); const d = ease(t) * tot; let i = 1; while (i < n && d > len[i]) i++; const k = (d - len[i - 1]) / (len[i] - len[i - 1]), a = K[Math.max(0, i - 2)], b = K[i - 1], c = K[i], e = K[Math.min(n, i + 1)]; const cr = (p, q, r, s) => 0.5 * (2 * q + (r - p) * k + (2 * p - 5 * q + 4 * r - s) * k * k + (3 * q - p - 3 * r + s) * k * k * k); this.pose({ pos: b.pos.map((_, j) => n > 1 ? cr(a.pos[j], b.pos[j], c.pos[j], e.pos[j]) : lerp(b.pos[j], c.pos[j], k)), yaw: lerp(b.yaw, c.yaw, k), pitch: lerp(b.pitch, c.pitch, k), fov: lerp(b.fov, c.fov, k), shift: lerp(b.shift, c.shift, k), sx: lerp(b.sx || 0, c.sx || 0, k), asp: c.asp, open: c.open, ev: Math.exp(lerp(Math.log(b.ev), Math.log(c.ev), k)), world: lerp(b.world, c.world, k), lamps: lerp(b.lamps || 0, c.lamps || 0, k) }); } }; this.touch(); });
  }
  stop() { if (this.tour) { const d = this.tour.done; this.tour = null; d(false); } }
  loop(now) {
    this.raf = 0; if (!this.on || !this.w || !this.s) return; const busy = this.tour || this.glide?.(now);
    if (this.tour) { const T = this.tour, t = Math.min(1, (now - T.t0) / T.ms); T.at(t); if (t >= 1 && this.tour === T) { this.tour = null; T.done(true); } }
    if (this.dirty) {
      this.dirty = false; this.camera(); const r = this.r; if (this.shadowDirty) { this.shadowDirty = false; const hid = [this.glass, this.sea, this.pageMesh, this.envMesh, this.skyMesh].filter(Boolean).map((m) => [m, m.visible]); hid.forEach(([m]) => { m.visible = false; }); this.u.sunMap.value = this.blankDepth ??= this.mkDepth(); this.scene.overrideMaterial = this.dMat; r.setRenderTarget(this.sunRT); r.clear(true, true, false); r.render(this.scene, this.cam); this.scene.overrideMaterial = null; this.u.sunMap.value = this.sunRT.depthTexture; hid.forEach(([m, v]) => { m.visible = v; }); }
      r.setRenderTarget(null); r.clear(); r.render(this.scene, this.cam); const dt = now - (this.prev || now); if (this.wasBusy && dt > 0 && dt < 400) { this.cost = lerp(this.cost, dt, 0.08); if (this.cost > 26 && this.dpr > 0.8 && now - (this.adj || 0) > 700) { this.dpr = Math.max(0.75, this.dpr * 0.82); this.adj = now; this.resize(); } } this.prev = now; this.wasBusy = true; this.onChange(this); this.wake(); return;
    }
    this.wasBusy = false; if (busy) { this.wake(); return; } if (this.settle(now)) this.wake();
  }
  mkDepth() { const t = new THREE.DepthTexture(1, 1); t.compareFunction = THREE.LessEqualCompare; return t; }
  // Still for a moment: accumulate light by path tracing over the raster frame, the same renderer that made the site's pictures.
  settle(now) {
    if (this.settled || this.noTrace || this.small) return false; if (now - this.last < 320) return true; const u = this.u, key = [this.id, u.cut.value.toArray().map((q) => q.toFixed(3)).join(), this.s.world > 0.5].join();
    if (!this.pt) { this.pt = new PathTracer(this.r); if (!this.pt.ok) { this.noTrace = true; return false; } }
    if (this.ptKey !== key) { if (this.pending !== key) { this.pending = key; const w = (this.worker ??= new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })); w.onerror = () => { this.noTrace = true; }; w.onmessage = ({ data }) => { if (data.key !== this.pending) return; this.pending = null; this.pt.packed(data.P); this.pt.reset(); this.ptKey = data.key; this.wake(); }; const c = u.cut.value.toArray(); w.postMessage({ id: this.id, key, cut: c[3] < 1e5 ? { n: c.slice(0, 3), d: c[3] } : null, env: this.s.world > 0.5 }); } return !this.pending; }
    const p = this.pt, q = p.u, k = Math.min(1, 1500 / Math.max(this.w, this.h) / Math.min(this.dpr, 1.25)) * Math.min(this.dpr, 1.25) * (this.ptScale || 1), W = Math.round(this.w * k), H = Math.round(this.h * k); p.size(W, H);
    for (const n of ['sunDir', 'sunCol', 'groundCol']) q[n].value.copy(u[n].value); q.skyTex.value = u.skyTex.value; q.cloudAmt.value = u.cloudAmt.value; q.camPos.value.copy(u.eye.value); q.camX.value.copy(u.X.value); q.camY.value.copy(u.Y.value); q.camZ.value.copy(u.Z.value); q.tanF.value.copy(u.tanF.value); q.shift.value.copy(u.shift.value); q.haze.value = u.haze.value; q.hazeCol.value.copy(u.hazeCol.value); p.portals(this.cut || this.s.world < 0.5 ? [] : this.B.portals); q.maxB.value = 6; q.clampL.value = 6; q.lampGain.value = u.lampOn.value; q.nLamp.value = u.lampOn.value > 0.01 ? u.nLamp.value : 0; u.lamps.value.forEach((l, i) => q.lamps.value[i].copy(l));
    p.p.ev.value = u.ev.value; p.p.wb.value.copy(u.wb.value); p.p.page.value.set(...PAGE); p.p.pageRef.value = u.pageRef.value;
    const dt = now - (this.ptPrev || now); this.ptPrev = now; if (p.n === 0) this.slow = 0; else if (dt > 140 && dt < 3000 && ++this.slow > 5) { if ((this.ptScale || 1) > 0.6) { this.ptScale = 0.6; p.reset(); this.slow = 0; } else { this.noTrace = true; return false; } }
    p.sample(); p.n++; const n = p.n; if (n === 10 || n === 18 || n === 30 || (n > 30 && n % 24 === 0)) { p.mix = Math.min(1, n / 40); p.show(null, n < 60 ? 5 : n < 150 ? 4 : 3, n < 60 ? 0.9 : 0.45, Math.min(1, 0.25 + n / 48)); } if (n >= 260) { this.settled = true; return false; } return true;
  }
  dispose() { this.dead = true; this.stop(); cancelAnimationFrame(this.raf); this.ro.disconnect(); document.removeEventListener('visibilitychange', this.vis); this.worker?.terminate(); this.pt?.dispose(); for (const p of this.vols.values()) Promise.resolve(p).then((t) => t?.dispose?.()).catch(() => {}); this.scene.traverse((m) => m.geometry?.dispose()); for (const m of [this.mat, this.clear, this.capMat, this.dMat, this.skyMesh.material]) m.dispose(); this.u.skyTex.value?.dispose(); this.sunRT.dispose(); this.r.dispose(); this.r.forceContextLoss(); this.r.domElement.remove(); }
}
