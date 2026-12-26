// Walking on the hall's stairs, up and down the lower flight: how far her real paws (not only
// where they should be) hang over or sink into the step while planted, how far
// a planted paw is out of its leg's reach, and how near her body comes to the
// steps (below 0: a step's edge is inside her). Side stills on one sheet.
//   node tools/qa/stairs-walk.mjs    (WAY=up,down, RUN=1, SHOTS=0, OUT, FLAGS, MOCHI=first)
import {open} from './lib.mjs';
import fs from 'node:fs'; import path from 'node:path'; import {execFileSync} from 'node:child_process';
const OUT = path.resolve(process.env.OUT || 'qa-out/stairs-walk.png'), DIR = OUT + '.frames', SHOTS = process.env.SHOTS !== '0', WAYS = (process.env.WAY || 'up,down').split(',');
fs.rmSync(DIR, {recursive: true, force: true}); fs.mkdirSync(DIR, {recursive: true});
const {page, step, look, close} = await open({seed: 7, width: 420, height: 360, flags: (process.env.FLAGS || '') + '&intro=0'});
await page.evaluate(() => {
  const m = kitten.cat.motion, u = m.update.bind(m); window.T = null;
  kitten.cat.update = (dt, t, ctl) => {
    u(dt, t, ctl); const c = kitten.cat, B = kitten.brain, V = c.root.position.constructor; if (!T || !ctl.ground || B.activity !== 'walk' || Math.abs(B.slope) < .2) return;
    T.n++;
    for (const [i, k] of ['RF', 'LF', 'RH', 'LH'].entries()) { const pw = m.paws[k]; if (pw.swing || pw.free) continue;
      const p = c.legs[i].sole.getWorldPosition(new V()), off = p.y - ctl.ground(p.x, p.z), g = T[k[1]]; g.n++; g.gap += Math.max(0, p.y - pw.pos.y); g.gapMax = Math.max(g.gapMax, p.y - pw.pos.y); g.out = Math.max(g.out, m.rig.legs[k].reachShort || 0); if (p.y - pw.pos.y > .12) T.bad.push(`${T.n} ${k} ${((p.y - pw.pos.y) * 100).toFixed(0)}cm x ${B.pos.x.toFixed(2)} paw ${(pw.pos.x - B.pos.x).toFixed(2)} ${(pw.pos.y - B.elevation).toFixed(2)} turn ${m.yawRate.toFixed(1)} slope ${B.slope.toFixed(2)} sit ${(B.stairW || 0).toFixed(2)}`); }
    if (T.n % 8 === 0) { const R = m.rig, v = new V(); let lo = 9; c.root.updateMatrixWorld(true); R.mesh.skeleton.update(); for (const i of R.bodySamples) { v.fromBufferAttribute(R.mesh.geometry.attributes.position, i); R.mesh.applyBoneTransform(i, v); v.applyMatrix4(R.mesh.matrixWorld); lo = Math.min(lo, v.y - ctl.ground(v.x, v.z)); } T.lo.push(lo); }
  };
  kitten.goTo('hall');
});
let n = 0, shots = 0;
await step(20);
for (const way of WAYS) { shots = 0;
  await page.evaluate(([way, run]) => { const B = kitten.brain; const p = kitten.hall.treadSpot(way === 'up' ? 0 : 11); B.mode = 'idle'; B.target = null; B.after = null; B.pos.set(p.x, 0, p.z); B.elevation = p.y; B.heading = way === 'up' ? Math.PI / 2 : -Math.PI / 2; B.speed = 0;
    const g = () => ({n: 0, gap: 0, gapMax: 0, out: 0}); T = {n: 0, F: g(), H: g(), lo: [], bad: []}; kitten.climbTo(way === 'up', () => { kitten.setActivity('sit', 1e9); T.done = true; }, run); }, [way, !!process.env.RUN]);
  for (let i = 0; i < +(process.env.N || 36); i++) {
    await step(20, 1 / 60);
    const r = await page.evaluate(() => { const B = kitten.brain; return {at: [B.pos.x, B.elevation, B.pos.z], s: B.slope, h: B.heading, done: T.done}; }); if (r.done) break;
    if (SHOTS && Math.abs(r.s) > .3 && i > 6 && i % 6 === 0 && shots++ < 4) { await look({focus: [r.at[0], r.at[1] + .1, r.at[2]], yaw: r.at[2] > 2.5 ? .05 : .05, pitch: .05, dist: 3.4}); await page.screenshot({path: `${DIR}/${String(n++).padStart(2, '0')}.png`}); }
  }
  const T = await page.evaluate(() => T), q = [...T.lo].sort((a, b) => a - b), f = v => (v * 100).toFixed(1).padStart(5);
  if (process.env.LOG) console.log(T.bad.filter((_, i) => i % 5 === 0).join('\n'));
  console.log(`${process.env.FLAGS || ''} ${way.padEnd(4)} real paw above its step, usual ${f(T.F.gap / T.F.n)} front ${f(T.H.gap / T.H.n)} hind, worst ${f(T.F.gapMax)} ${f(T.H.gapMax)}  out of reach worst ${f(T.F.out)} ${f(T.H.out)}  body over the steps: lowest ${f(q[0])} usual ${f(q[q.length >> 1])} cm  frames ${T.n}`);
}
await close();
if (SHOTS) { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', `${DIR}/%02d.png`, '-vf', `tile=4x${Math.ceil(n / 4)}`, '-frames:v', '1', OUT]); console.log('wrote', OUT); }
fs.rmSync(DIR, {recursive: true, force: true});
