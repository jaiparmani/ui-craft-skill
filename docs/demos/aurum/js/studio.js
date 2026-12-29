// The light: a black room with softboxes, baked once into the reflection map. Metal shows this room and nothing else.
import * as THREE from 'three';
import { compile, environment } from './warm.js';

const V = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
function panel(w, h, pos, color, k, { fall = 0.12, gx = 0, gy = 0, look = [0, 0, 0] } = {}) {
  const m = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, toneMapped: false, uniforms: { c: { value: new THREE.Color(...color).multiplyScalar(k) }, f: { value: fall }, g: { value: new THREE.Vector2(gx, gy) } }, vertexShader: V,
    fragmentShader: 'uniform vec3 c; uniform float f; uniform vec2 g; varying vec2 vUv; void main(){ vec2 e=min(vUv,1.-vUv)/f; float a=smoothstep(0.,1.,min(e.x,1.))*smoothstep(0.,1.,min(e.y,1.)); float s=mix(1.,mix(.08,1.,g.x>0.?vUv.x:1.-vUv.x),abs(g.x))*mix(1.,mix(.08,1.,g.y>0.?vUv.y:1.-vUv.y),abs(g.y)); gl_FragColor=vec4(c*a*s,1.); }',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(...pos); p.lookAt(...look); return p;
}

export async function studioEnv(renderer, size) {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.SphereGeometry(30, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, toneMapped: false, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    // green rubber mat behind the watch, dark room in front of it
    fragmentShader: 'varying vec3 d; void main(){ vec3 mat=mix(vec3(.060,.054,.046),vec3(.25,.232,.20),smoothstep(-.7,.8,d.y+d.x*.35)); vec3 rm=mix(vec3(.030,.030,.030),vec3(.12,.12,.12),smoothstep(-.6,1.,d.y)); gl_FragColor=vec4(mix(rm,mat,smoothstep(.05,-.5,d.z)),1.); }',
  }));
  s.add(room);
  s.add(panel(11, 5, [0.5, 8, 5], [1, 0.985, 0.95], 3.7, { gy: -0.75, fall: 0.1 }));      // overhead softbox, falls off towards the lens
  s.add(panel(2.0, 11, [-8.5, 0.5, 4.2], [0.95, 0.98, 1], 8.5, { fall: 0.16 }));           // tall strip, left
  s.add(panel(0.5, 11, [-7.2, 0.5, 7.4], [0.95, 0.98, 1], 4.5, { fall: 0.2 }));             // thin strip beside it: the double line on a bevel
  s.add(panel(5, 9, [9.5, 1.5, 2.2], [0.92, 0.97, 1], 2.3, { gx: 0.8, fall: 0.2 }));        // large, dim, cool, right
  s.add(panel(8, 1.6, [1.5, -8.5, 3.5], [1, 0.9, 0.78], 3.2, { fall: 0.3 }));               // warm kicker from below
  s.add(panel(13, 6, [-1, 5.6, 12], [1, 0.99, 0.97], 0.95, { gy: 0.95, fall: 0.35 }));      // broad card above the lens for flat faces
  s.add(panel(5, 9, [-10, 2, -5], [0.98, 0.99, 1], 1.5, { gy: 0.8, fall: 0.3 }));           // edge light from behind, for parts seen side on
  s.add(panel(4, 8, [10, 1, -5], [1, 0.96, 0.9], 0.9, { gy: 0.8, fall: 0.3 }));
  s.add(panel(2.2, 2.6, [4.6, -3.4, 11], [1, 0.97, 0.92], 0.9, { fall: 0.45 }));            // small fill, low right
  return environment(renderer, s, { near: 0.1, far: 60, size });
}

// The bench mat fills the frame behind the watch. It is printed in centimetres at the same scale as the watch in front of it.
export class Bench {
  constructor(size = 512) {
    const o = { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: true };
    this.a = new THREE.WebGLRenderTarget(size, size, o); this.b = new THREE.WebGLRenderTarget(size, size, { ...o, depthBuffer: false }); this.c = new THREE.WebGLRenderTarget(size, size, { ...o, depthBuffer: false });
    this.range = 7; this.cam = new THREE.OrthographicCamera(-this.range, this.range, this.range, -this.range, 0.1, 60);
    this.flat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false });
    this.blur = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: 'uniform sampler2D t; uniform vec2 d; varying vec2 u; void main(){ vec4 a=vec4(0.); float w=0.; for(int i=-10;i<=10;i++){ float x=float(i)/10.; float g=exp(-3.*x*x); a+=g*texture2D(t,u+d*x); w+=g; } gl_FragColor=a/w; }',
    });
    this.fs = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.blur); this.fs.frustumCulled = false; this.fsScene = new THREE.Scene(); this.fsScene.add(this.fs);
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { tight: { value: this.b.texture }, wide: { value: this.c.texture }, ext: { value: new THREE.Vector2(1, 1) }, off: { value: new THREE.Vector2() }, range: { value: this.range }, lift: { value: 0 }, amt: { value: 1 }, px: { value: 0.01 }, css: { value: 0.01 }, lit: { value: new THREE.Vector2(-0.45, 0.5) } },
      vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=vec4(position.xy,1.,1.); }',
      fragmentShader: /* glsl */`
        uniform sampler2D tight, wide; uniform vec2 ext, off; uniform float range, lift, amt, px, css; uniform vec2 lit; varying vec2 u;
        float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float rule(vec2 m, float s, float w){ vec2 g=abs(fract(m/s+.5)-.5)*s; float l=min(g.x,g.y); return 1.-smoothstep(w*.5,w*.5+px*1.1,l); }
        void main(){
          vec2 m=u*ext-off;                                            // centimetres from the middle of the watch
          vec3 a=vec3(0.440,0.533,0.462), b=vec3(0.262,0.345,0.290);      // linear light
          float fall=length((u-lit)*vec2(.62,.62)); vec3 c=mix(a,b,smoothstep(.1,1.35,fall));
          float cm=rule(m,1.,max(px*1.,.006)), mm=rule(m,.1,px*.9)*smoothstep(.0042,.0016,css);
          float five=rule(m,5.,max(px*1.6,.012));
          c=mix(c,c*.70,max(cm*.42,max(mm*.20,five*.55)));
          c*=1.+(h2(floor(gl_FragCoord.xy))-.5)*.022;
          vec2 s=(m-vec2(.10,-.16)*(1.+lift*2.2))/(range*2.)+.5, s2=(m-vec2(.28,-.46)*(1.+lift*1.8))/(range*2.)+.5;
          float st=texture2D(tight,s).r*(1.-lift*.85), sw=texture2D(wide,s2).r;
          vec3 sh=vec3(.020,.050,.036);
          c=mix(c,sh,clamp((st*.50+sw*.40*(1.-lift*.35))*amt,0.,.92));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -100;
  }
  // the shaders `shadow` needs, compiled ahead of time
  async warm(renderer, scene, geo) { await compile(renderer, scene, this.cam, [[geo, this.flat]], this.a); await compile(renderer, this.fsScene, this.cam0 ??= new THREE.Camera(), [[geo, this.blur]], this.a); }
  shadow(renderer, scene, center, lift) {
    const { x, y, z } = center, vis = this.mesh.visible, env = scene.environment;
    this.cam.position.set(x, y, z + 30); this.cam.layers.set(1); this.cam.updateMatrixWorld();
    this.mesh.visible = false; scene.overrideMaterial = this.flat; scene.environment = null;
    renderer.setRenderTarget(this.a); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, this.cam);
    scene.overrideMaterial = null; scene.environment = env; this.mesh.visible = vis;
    const pass = (src, dst, dx, dy) => { this.blur.uniforms.t.value = src.texture; this.blur.uniforms.d.value.set(dx, dy); renderer.setRenderTarget(dst); renderer.render(this.fsScene, this.cam0 ??= new THREE.Camera()); };
    const t = 0.016 + lift * 0.05, w = 0.055 + lift * 0.075;
    pass(this.a, this.c, t, 0); pass(this.c, this.b, 0, t); pass(this.b, this.a, w, 0); pass(this.a, this.c, 0, w);
    renderer.setRenderTarget(null);
  }
  dispose() { [this.a, this.b, this.c].forEach((t) => t.dispose()); }
}
