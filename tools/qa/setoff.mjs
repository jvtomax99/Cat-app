// Setting off while turning: from a stand or a sit she walks to a spot at
// each angle round her (left and right, floor of the study), read 60 times a
// second with nothing drawn. Prints, per angle, how far planted paws slide
// (each paw, cm), the worst single slide, the worst leg stretch, how fast a
// stepping paw goes at most and for how many frames no paw is down.
//   node tools/qa/setoff.mjs    (ANGLES=45,90 FPS=60 LOG=1 every slide, FLAGS, SEED, MOCHI=first)
import {open} from './lib.mjs';
const FPS = +(process.env.FPS || 60), ANGLES = (process.env.ANGLES || '30,60,90,135,180').split(',').map(Number).flatMap(a => [a, -a]);
const {page, step, close} = await open({seed: +(process.env.SEED || 7), flags: process.env.FLAGS || ''});
await page.evaluate(() => {
  const m = kitten.cat.motion, u = m.update.bind(m), last = {};
  window.T = null;
  kitten.cat.update = (dt, t, ctl) => {
    u(dt, t, ctl); if (!T) { for (const k in m.paws) last[k] = null; return; }
    T.n++;
    for (const k in m.paws) {
      const pw = m.paws[k], planted = !pw.swing && !pw.free, p = last[k];
      T.stretch = Math.max(T.stretch, planted ? m.rig.legs[k].reachShort || 0 : 0);
      if (planted && p?.planted) {
        const d = Math.hypot(pw.pos.x - p.x, pw.pos.z - p.z);
        if (d > 1e-4) { T.run[k] = (T.run[k] || 0) + d; T.slide[k] = (T.slide[k] || 0) + d; T.worst = Math.max(T.worst, T.run[k]); T.log.push(`${k} ${(d * 100).toFixed(2)}cm frame ${T.n} speed ${m.vel.length().toFixed(2)} turn ${m.yawRate.toFixed(2)} swings ${Object.entries(m.paws).filter(([, q]) => q.swing).map(([k, q]) => k + (q.swing.early ? 'e' : q.swing.gait ? '' : 's')).join('+')}`); }
      } else T.run[k] = 0;
      if (planted !== p?.planted && !planted) T.steps++;
      if (p && Math.hypot(pw.pos.x - p.x, pw.pos.z - p.z) / dt > 5) T.log.push(`${k} hop ${(Math.hypot(pw.pos.x - p.x, pw.pos.z - p.z) * 100).toFixed(1)}cm frame ${T.n} was ${p.sw} now ${JSON.stringify(pw.swing && {e: pw.swing.early, u: pw.swing.u, d: pw.swing.duty})} ph ${m.phase.toFixed(3)} speed ${m.vel.length().toFixed(2)} turn ${m.yawRate.toFixed(2)}`);
      if (p && dt > 0) T.fast = Math.max(T.fast, Math.hypot(pw.pos.x - p.x, pw.pos.z - p.z) / dt);
      if (Object.values(m.paws).every(q => q.swing)) T.none++;
      last[k] = {x: pw.pos.x, z: pw.pos.z, planted, sw: pw.swing && `${pw.swing.early ? 'early' : pw.swing.gait ? 'gait' : 'stand'} ${(pw.swing.u ?? 0).toFixed(2)}`};
    }
  };
});
const X = +(process.env.X || .2), Z = +(process.env.Z || .9);
let all = 0, worstAll = 0;
console.log('from   angle  slide LF    RF    LH    RH   worst one  stretch  steps  fastest paw (m/s)  none down');
for (const from of (process.env.FROM || 'stand,sit').split(',')) for (const a of ANGLES) {
  await page.evaluate(([from, X, Z]) => { const B = kitten.brain; T = null; B.target = null; B.after = null; B.mode = 'idle'; B.perch = null; B.speed = 0; B.turnRate = 0; B.elevation = 0; B.pos.set(X, 0, Z); B.heading = 0; kitten.setActivity(from === 'stand' ? 'pause' : from, 1e9); }, [from, X, Z]);
  await step(60);
  await page.evaluate(([a, X, Z]) => { const B = kitten.brain, h = B.heading; T = {n: 0, slide: {}, run: {}, worst: 0, stretch: 0, steps: 0, fast: 0, none: 0, log: []}; const r = h + a * Math.PI / 180, d = 1.2; kitten.walkTo(kitten.brain.pos.clone().set(B.pos.x + Math.sin(r) * d, 0, B.pos.z + Math.cos(r) * d), () => {}); }, [a, X, Z]);
  await step(Math.round(FPS * 2.2), 1 / FPS);
  const r = await page.evaluate(() => ({...T, at: [kitten.brain.pos.x, kitten.brain.pos.z, kitten.brain.activity]}));
  const s = k => ((r.slide[k] || 0) * 100).toFixed(1).padStart(5);
  all += Object.values(r.slide).reduce((x, y) => x + y, 0); worstAll = Math.max(worstAll, r.worst);
  console.log(`${from.padEnd(6)} ${String(a).padStart(4)}   ${s('LF')} ${s('RF')} ${s('LH')} ${s('RH')}   ${(r.worst * 100).toFixed(1).padStart(5)}cm  ${(r.stretch * 100).toFixed(1).padStart(5)}cm  ${String(r.steps).padStart(4)}  ${r.fast.toFixed(1).padStart(5)}  ${r.none / 4}` + (process.env.LOG ? '\n  ' + r.at + '\n  ' + r.log.join('\n  ') : ''));
}
console.log(`all slides ${(all * 100).toFixed(1)}cm, worst one ${(worstAll * 100).toFixed(1)}cm`);
await close();
