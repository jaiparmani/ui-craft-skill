// Long jobs are generators that yield often. `gently` runs one in slices of a few milliseconds, so taps, scrolling and painting get in between;
// `atOnce` runs the same job straight through, for when the result is needed now.
const SLICE = 8, ch = new MessageChannel(), waiting = []; ch.port1.onmessage = () => waiting.shift()?.();
// A message to ourselves joins the back of the queue. scheduler.yield() would jump it: every slice would run before any waiting timer, for the whole job.
const breathe = () => new Promise((r) => { waiting.push(r); ch.port2.postMessage(0); });
let until = 0;
export async function pause() { if (performance.now() >= until) { await breathe(); until = performance.now() + SLICE; } }
export async function gently(job) { for (;;) { await pause(); let r; do r = job.next(); while (!r.done && performance.now() < until); if (r.done) return r.value; } }
export function atOnce(job) { let r; do r = job.next(); while (!r.done); return r.value; }
