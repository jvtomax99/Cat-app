// In and out of her study bed over its rim, a few times, read 30 times a
// second: how often and how far a planted leg is out of reach, how far any
// paw's sole is into the rim, and how low her belly comes over it.
//   node tools/qa/bed-rim.mjs     (TRIPS=4, LOG=1, FLAGS, SEED, MOCHI=first)
import {open} from './lib.mjs';
const {page, step, close} = await open({seed: +(process.env.SEED || 7), flags: process.env.FLAGS || ''});
await page.evaluate(() => {
  const c = kitten.cat, m = c.motion, u = m.update.bind(m), V = c.root.position.constructor, v = new V(); window.R = {n: 0, over: 0, max: 0, belly: 9, jolt: 0, log: []}; let y1 = null, y2 = null;
  c.update = (dt, t, ctl) => {
    u(dt, t, ctl); if (!ctl.ground || kitten.brain.activity !== 'walk') { y1 = y2 = null; return; }
    R.n++; let worst = 0, who = '';
    for (const k in m.paws) if (!m.paws[k].swing && !m.paws[k].free && (m.rig.legs[k].reachShort || 0) > worst) { worst = m.rig.legs[k].reachShort; who = k; }
    if (worst > .02) { R.over++; R.log.push(`${who} ${(worst * 100).toFixed(1)}cm at ${kitten.brain.pos.x.toFixed(2)},${kitten.brain.pos.z.toFixed(2)} height ${kitten.brain.elevation.toFixed(2)} paw on ${m.paws[who].pos.y.toFixed(2)} sag ${((m.sag || 0) * 100).toFixed(1)}`); }
    R.max = Math.max(R.max, worst);
    c.bones.spine.getWorldPosition(v); R.belly = Math.min(R.belly, v.y - ctl.ground(v.x, v.z));
    const y = c.bones.hips.getWorldPosition(v).y; if (y2 !== null) R.jolt = Math.max(R.jolt, Math.abs(y - 2 * y1 + y2) / dt / dt); y2 = y1; y1 = y;
  };
});
const bed = await page.evaluate(() => [kitten.room.bed.position.x, kitten.room.bed.position.z, kitten.room.bedR]);
if (process.env.LOG) console.log('bed', bed.map(v => v.toFixed(2)).join(', '));
// (In by the front and out over the rim's other sides: on to the sill, her
// usual way out, then the open floor.)
for (let i = 0; i < +(process.env.TRIPS || 4); i++) for (const to of ['in', i % 2 ? 'out' : 'sill']) {
  await page.evaluate(([to, i]) => { const b = kitten.room.bed.position, B = kitten.brain; B.mode = 'idle'; kitten.setActivity('sit', 1e9);
    if (B.perch) { B.perch = null; B.elevation = 0; B.pos.set(.2, 0, .9); }
    if (to === 'sill') { kitten.jumpTo('sill', () => kitten.setActivity('sit', 1e9), 1e9); return; }
    const p = B.pos.clone(); if (to === 'in') p.set(b.x, 0, b.z); else p.set([.2, 1.2, -.6, 1.8][i % 4], 0, [.9, 1.4, 1.6, .4][i % 4]); kitten.walkTo(p, () => kitten.setActivity('sit', 1e9)); }, [to, i]);
  await step(170, 1 / 30);
}
const r = await page.evaluate(() => R);
console.log(`frames near the bed ${r.n}, stretched over 2 cm ${(100 * r.over / r.n).toFixed(1)}%, worst ${(r.max * 100).toFixed(1)}cm; spine over the ground at least ${(r.belly * 100).toFixed(0)}cm; hips up and down, worst change of speed ${r.jolt.toFixed(0)} m/s2`);
if (process.env.LOG) console.log(r.log.join('\n'));
await close();
