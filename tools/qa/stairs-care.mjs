// Petted, brushed, brushed past and called to play while she rests on the
// stairs: how far her planted paws are from the step under them, the worst
// stretch, the biggest jolt of her hips, where she ends up, and a sheet of stills.
//   node tools/qa/stairs-care.mjs   (STEP=5, WHAT=pet,petfast,petwalk,brush,swat,play, SHOTS=0, OUT, FLAGS, SEED)
import {open} from './lib.mjs';
import fs from 'node:fs'; import path from 'node:path'; import {execFileSync} from 'node:child_process';
const STEP = +(process.env.STEP || 5), WHAT = (process.env.WHAT || 'pet,petfast,petwalk,brush,swat,play').split(',');
const OUT = path.resolve(process.env.OUT || 'qa-out/stairs-care.png'), DIR = OUT + '.frames', SHOTS = process.env.SHOTS !== '0';
fs.rmSync(DIR, {recursive: true, force: true}); fs.mkdirSync(DIR, {recursive: true});
const {page, step, look, close} = await open({seed: +(process.env.SEED || 7), width: 420, height: 360, flags: (process.env.FLAGS || '') + '&intro=0'});
await page.evaluate(() => {
  const m = kitten.cat.motion, u = m.update.bind(m); let last = null, lv = null; window.T = null;
  kitten.cat.update = (dt, t, ctl) => {
    u(dt, t, ctl); window.ctl = ctl; const c = kitten.cat, V = c.root.position.constructor, h = c.bones.hips.getWorldPosition(new V());
    const v = last && h.clone().sub(last).divideScalar(dt), acc = v && lv ? v.clone().sub(lv).divideScalar(dt).length() : 0; last = h; lv = v; if (!T) return;
    T.n++; if (T.n > 2 && acc > T.acc) { T.acc = acc; T.accAt = T.n; }
    for (const [i, k] of ['RF', 'LF', 'RH', 'LH'].entries()) { const pw = m.paws[k]; if (pw.swing || pw.free || k === 'RF' && ctl.swat > .02) continue;
      const p = c.legs[i].sole.getWorldPosition(new V()), g = ctl.ground ? ctl.ground(p.x, p.z) : kitten.brain.elevation, off = p.y - g; if (Math.abs(off) > Math.abs(T.off)) { T.off = off; T.offAt = `${k} frame ${T.n} ${kitten.brain.activity}`; }
      const s = m.rig.legs[k].reachShort || 0; if (s > T.stretch) { T.stretch = s; T.stretchAt = `${k} frame ${T.n} ${kitten.brain.activity}`; } }
  };
  kitten.goTo('hall');
});
let n = 0;
for (const w of WHAT) {
  await page.evaluate(([i, w]) => { const B = kitten.brain, p = kitten.hall.treadSpot(i); T = null; Object.assign(kitten.pet || {}, {energy: 80, bond: 60}); B.mode = 'idle'; B.pounce = null; B.target = null; B.after = null; B.jump = null; B.perch = null; B.content = 0; B.pos.set(p.x, 0, p.z); B.elevation = p.y; B.heading = -Math.PI / 2; B.speed = 0; kitten.setActivity('sit', 1e9); }, [STEP, w]);
  await step(80);
  if (w === 'petwalk') { await page.evaluate(() => { kitten.climbTo(true, () => {}); }); await step(30); }
  await page.evaluate(w => { const B = kitten.brain; T = {n: 0, acc: 0, off: 0, stretch: 0};
    if (w.startsWith('pet')) kitten.act('pet', {zone: 'head'}); else if (w === 'swat') { B.swatAt = B.pos.clone().set(B.pos.x + Math.sin(B.heading) * .6, B.elevation + .1, B.pos.z + Math.cos(B.heading) * .6); kitten.setActivity('swat', kitten.SWAT, () => kitten.setActivity('sit')); } else kitten.act(w); }, w);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) { await step(w === 'play' ? 40 : 12, 1 / 60); if (w === 'petfast') await page.evaluate(() => kitten.act('pet', {zone: 'chin', stroke: true})); }
    if (w === 'play' || w === 'brush') await step(60, 1 / 60);
    if (w === 'petfast') await step(50, 1 / 60);
    if (SHOTS) { const r = await page.evaluate(() => { const B = kitten.brain; return {at: [B.pos.x, B.elevation, B.pos.z], h: B.heading}; }); await look({focus: [r.at[0] - Math.sin(r.h) * .1, r.at[1] + .3, r.at[2] - Math.cos(r.h) * .1], yaw: r.h - .9, pitch: .2, dist: 3.6}); await page.screenshot({path: `${DIR}/${String(n++).padStart(2, '0')}.png`}); }
  }
  const r = await page.evaluate(() => ({...T, a: kitten.brain.activity, mode: kitten.brain.mode, y: kitten.brain.elevation}));
  console.log(`${w.padEnd(8)} paw off its step ${(r.off * 100).toFixed(1)}cm (${r.offAt})  stretch ${(r.stretch * 100).toFixed(1)}cm (${r.stretchAt || '-'})  jolt ${r.acc.toFixed(0)} m/s2 at frame ${r.accAt}  ends ${r.mode} ${r.a} height ${r.y.toFixed(2)}`);
}
await close();
if (SHOTS) { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', `${DIR}/%02d.png`, '-vf', `tile=4x${WHAT.length}`, '-frames:v', '1', OUT]); console.log('wrote', OUT); }
fs.rmSync(DIR, {recursive: true, force: true});
