// Builds the acceleration structure for the live path tracer off the main thread.
import { triangles, box, M } from './solid.js'; import { pack } from './bvh.js';
const load = { wall: () => import('./buildings/wall.js'), library: () => import('./buildings/library.js'), shed: () => import('./buildings/shed.js'), baths: () => import('./buildings/baths.js') }, cache = {};
onmessage = async ({ data: { id, key, cut, env } }) => {
  const Z = cache[id] ??= (await load[id]().then((B) => ({ ...B.build(), base: B.block.base }))), T = triangles([...Z.solids, ...(env ? Z.env : [box(-400, Z.base - 1, -400, 400, Z.base, 400, M.board, { nocut: true })])], cut), P = pack(T);
  postMessage({ key, P }, [P.nodes.data.buffer, P.tris.data.buffer]);
};
