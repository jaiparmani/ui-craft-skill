// Shaders take far longer on a first visit than ever again, because nothing is cached yet. Compiling one in the middle of a frame freezes the page,
// so everything here is compiled ahead of time, off to the side, and awaited.
import * as THREE from 'three';
import { pause } from './pace.js';

// Resolves when the graphics chip has done everything asked of it so far. Never blocks: it asks, then asks again a little later.
async function settled(gl) {
  const x = gl.getContext(), done = x.fenceSync(x.SYNC_GPU_COMMANDS_COMPLETE, 0), end = performance.now() + 30000; x.flush();
  while (done && !x.isContextLost() && performance.now() < end && x.clientWaitSync(done, 0, 0) === x.TIMEOUT_EXPIRED) await new Promise((r) => setTimeout(r, 4));
  x.deleteSync(done);
}

// pairs: [geometry, material]. A material needs one program for the screen and another for each kind of picture it is drawn into; pass `target` for the second.
export async function compile(gl, scene, cam, pairs, target = null) {
  const group = new THREE.Group(), was = () => gl.getRenderTarget(), tells = gl.extensions.has('KHR_parallel_shader_compile'); // without it, asking whether a shader is ready means waiting for it
  for (const [g, m] of pairs) {
    await pause(); const o = new THREE.Mesh(g, m), keep = was(); o.receiveShadow = true; group.add(o);
    gl.setRenderTarget(target); gl.compile(o, cam, scene); gl.setRenderTarget(keep); if (!tells) await settled(gl);
  }
  await pause(); const keep = was(); gl.setRenderTarget(target); const done = gl.compileAsync(group, cam, scene); gl.setRenderTarget(keep); await done;
  for (const [, m] of pairs) { await pause(); gl.properties.get(m).currentProgram?.getUniforms(); } // reading a program back is slow too, so not all in one frame
}

// Some drivers finish a shader only when it is first drawn. Draw each mesh once, alone, and let the graphics chip catch up before the next.
// Call it while the canvas is hidden, or with a `target`. `skip` is hidden but not drawn. Nothing stays changed between draws, so a live scene can carry on.
export async function rehearse(gl, scene, cam, meshes, target = null, skip = null) {
  const seen = new Set();
  for (const m of meshes) {
    if (m === skip) continue; await pause(); const was = meshes.map((o) => o.visible), cull = m.frustumCulled, keep = gl.getRenderTarget();
    for (const o of meshes) o.visible = o === m; m.frustumCulled = false; gl.setRenderTarget(target); gl.render(scene, cam); gl.setRenderTarget(keep); m.frustumCulled = cull; meshes.forEach((o, i) => { o.visible = was[i]; });
    if (seen.has(m.material)) continue; seen.add(m.material); await settled(gl);
  }
}

// PMREMGenerator.fromScene, with its shaders compiled first. The generator makes its materials on first use, so ask it for them without drawing.
export async function environment(gl, s, { blur = 0, near = 0.1, far = 100, size = 256 } = {}) {
  const p = new THREE.PMREMGenerator(gl), cam = new THREE.PerspectiveCamera(90, 1, near, far), pairs = []; s.traverse((o) => { if (o.isMesh) pairs.push([o.geometry, o.material]); });
  try {
    p._setSize(size); const src = p._getSourceTarget(true), maker = p._cubeMapGenerator, draw = maker.render; maker.render = () => {};
    try { p._applyPMREM({ texture: { mipmaps: [] } }); if (blur) p._blur({ texture: null }, blur); } finally { maker.render = draw; }
    const box = new THREE.BoxGeometry(); for (const m of [p._ggxMaterial, p._integrationMaterial, p._blurMaterial]) if (m) pairs.push([box, m]);
    await compile(gl, s, cam, pairs, src); box.dispose();
  } catch (e) { console.info('environment shaders compile on first use', e); }
  await pause(); const t = p.fromScene(s, blur, near, far, { size }); p.dispose(); s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
}
