// Chasing the toy: a playtime with the toy steered about the rug (seeded:
// darts, a sweep, held still so she pounces), her own play with the ball,
// and a long straight run, read FPS times a second with nothing drawn.
// Prints, per part and leg, how far planted paws slide, the worst single
// slide, the worst stretch of a planted leg and the biggest one-frame hop.
//   node tools/qa/chase.mjs    (SEEDS=1,2,3 FPS=60 PARTS=play,solo,run LOG=1 every slide over 1 cm, FLAGS, MOCHI=first)
import {open} from './lib.mjs';
const FPS = +(process.env.FPS || 60), SEEDS = (process.env.SEEDS || '1,2,3').split(',').map(Number), PARTS = (process.env.PARTS || 'play,solo,run').split(',');
const {page, step, close} = await open({seed: 7, flags: process.env.FLAGS || ''});
await page.evaluate(() => {
  const m = kitten.cat.motion, u = m.update.bind(m), last = {}; window.T = null;
  kitten.cat.update = (dt, t, ctl) => {
    u(dt, t, ctl); if (!T) { for (const k in m.paws) last[k] = null; return; }
    T.n++; const B = kitten.brain, pc = B.pounce, what = pc ? 'pounce' : B.activity;
    for (const k in m.paws) {
      const pw = m.paws[k], planted = !pw.swing && !pw.free && !(k === 'RF' && ctl.swat > .02), p = last[k];
      const r = T.legs[`${what.padEnd(7)} ${k}`] ??= {n: 0, slide: 0, worst: 0, stretch: 0, over: 0, hop: 0}, s = planted ? m.rig.legs[k].reachShort || 0 : 0;
      r.n++; r.stretch = Math.max(r.stretch, s); if (s > .04) r.over++;
      const d = p ? Math.hypot(pw.pos.x - p.x, pw.pos.z - p.z) : 0, st = `${T.part} ${what} ${k} t ${(T.n * dt).toFixed(2)} speed ${m.vel.length().toFixed(2)} turn ${m.yawRate.toFixed(1)} run ${(m.runW || 0).toFixed(2)} trot ${(m.trotW || 0).toFixed(2)}`;
      if (planted && p?.planted) {
        if (d > 1e-4) { T.run[k] = (T.run[k] || 0) + d; r.slide += d; r.worst = Math.max(r.worst, T.run[k]); }
        else { if (T.run[k] > .01) T.log.push(`${st} slid ${(T.run[k] * 100).toFixed(1)}cm`); T.run[k] = 0; }
      } else { if (T.run[k] > .01) T.log.push(`${st} slid ${(T.run[k] * 100).toFixed(1)}cm, then up`); T.run[k] = 0; r.hop = Math.max(r.hop, d * dt * 60); if (d > .16 * dt * 60) T.log.push(`${st} hop ${(d * 100).toFixed(1)}cm`); }
      if (s > .04) T.log.push(`${st} stretch ${(s * 100).toFixed(1)}cm`);
      last[k] = {x: pw.pos.x, z: pw.pos.z, planted};
    }
  };
});
const sum = {};
for (const part of PARTS) for (const seed of SEEDS) {
  await page.evaluate(([part, seed]) => {
    const B = kitten.brain; T = null; __seed(seed * 7919); B.mode = 'idle'; B.pounce = null; B.target = null; B.after = null; B.perch = null; B.speed = 0; B.turnRate = 0; B.elevation = 0; B.sprint = false;
    B.pos.set(0, 0, .5); B.heading = 0; kitten.setActivity('pause', 1e9);
  }, [part, seed]);
  await step(40);
  await page.evaluate(([part]) => {
    T = {n: 0, part, legs: {}, run: {}, log: []};
    if (part === 'play') kitten.startPlay(); else if (part === 'solo') kitten.startSolo();
  }, [part]);
  if (part === 'run') for (const [x, z] of [[-1.7, 1.4], [1.7, 1.4], [-1.7, .3], [1.7, 1.6], [0, .4]]) {
    await page.evaluate(([x, z]) => kitten.walkTo(kitten.brain.pos.clone().set(x, 0, z), () => {}, true), [x, z]); await step(Math.round(FPS * 2), 1 / FPS);
  } else for (let i = 0; i < 16; i++) {
    // (Dart, dart, sweep near her, then hold still a while.)
    if (part === 'play') await page.evaluate(i => { const r = Math.random, B = kitten.brain; if (i % 4 === 3) return; if (i % 4 === 2) kitten.toyTarget.set(B.pos.x + (r() - .5) * 1.6, .13, B.pos.z + (r() - .5) * 1.2); else kitten.toyTarget.set((r() - .5) * 3.4, .13, .3 + r() * 1.4); }, i);
    await step(Math.round(FPS * 1.3), 1 / FPS);
  }
  const r = await page.evaluate(() => ({legs: T.legs, log: T.log}));
  for (const [k, v] of Object.entries(r.legs)) { const q = sum[`${part.padEnd(5)} ${k}`] ??= {n: 0, slide: 0, worst: 0, stretch: 0, over: 0, hop: 0}; for (const c of ['n', 'slide', 'over']) q[c] += v[c]; for (const c of ['worst', 'stretch', 'hop']) q[c] = Math.max(q[c], v[c]); }
  if (process.env.LOG) console.log(`-- ${part} seed ${seed}\n` + r.log.join('\n'));
}
console.log('part  doing   leg  frames   slide  worst one  stretch  frames>4cm   hop');
for (const [k, r] of Object.entries(sum).sort()) if (r.n > 20) console.log(`${k}  ${String(r.n).padStart(6)}  ${(r.slide * 100).toFixed(1).padStart(6)}  ${(r.worst * 100).toFixed(1).padStart(9)}  ${(r.stretch * 100).toFixed(1).padStart(7)}  ${String(r.over).padStart(10)}  ${(r.hop * 100).toFixed(1).padStart(4)}`);
for (const part of PARTS) { const q = Object.entries(sum).filter(([k]) => k.startsWith(part)).map(([, r]) => r); console.log(`${part}: all slides ${(q.reduce((a, r) => a + r.slide, 0) * 100).toFixed(1)}cm, worst one ${(Math.max(...q.map(r => r.worst)) * 100).toFixed(1)}cm, worst stretch ${(Math.max(...q.map(r => r.stretch)) * 100).toFixed(1)}cm`); }
await close();
