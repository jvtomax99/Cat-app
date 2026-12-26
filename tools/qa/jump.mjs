// Her jumps, close up: a film strip (one picture, frames left to right, top
// to bottom) and the numbers that say whether it is a cat's jump. Quick: only
// the frames in the strip are drawn.
//   PERCH=mantel PART=up|down node tools/qa/jump.mjs    (OUT=qa-out/jump-up.png, or .mp4 for a clip, SEED=7,
//   EVERY=2 frames between pictures, STRIP=0 numbers only, KITCHEN=1 for a kitchen perch (or PERCH=vacuum PART=down),
//   SIDE=1|-1 which side it's filmed from, FLAGS, JSON=file.json every frame)
// Prints: how long the push, flight and landing take; the hardest change of
// speed in each (m/s2; in flight, gravity taken off: a thrown thing reads 0);
// how long the hind paws stay down after her body starts up, how far a planted
// paw slides, and which paws touch down first and how long before the others.
import {open} from './lib.mjs';
import fs from 'node:fs'; import path from 'node:path'; import {execFileSync} from 'node:child_process';
const PERCH = process.env.PERCH || 'mantel', PART = process.env.PART || 'up', EVERY = +(process.env.EVERY || 2), STRIP = process.env.STRIP !== '0', SIDE = +(process.env.SIDE || (PART === 'up' ? 1 : -1));
const OUT = path.resolve(process.env.OUT || `qa-out/jump-${PERCH}-${PART}.png`), DIR = OUT + '.frames';
const {page, close} = await open({seed: +(process.env.SEED || 7), width: 420, height: 360, kitchen: !!process.env.KITCHEN, flags: (process.env.FLAGS || '') + '&intro=0'});
await page.evaluate(([perch, part]) => {
  const V = kitten.cat.root.position.constructor, B = kitten.cat.bones, r = kitten.renderer, render = r.render;
  __vt.on = true;
  window.soles = () => { const o = {}; ['RF', 'LF', 'RH', 'LH'].forEach((k, i) => { const p = kitten.cat.legs[i].sole.getWorldPosition(new V()); o[k] = [p.x, p.y, p.z]; }); return o; };
  window.tick = draw => { r.render = draw ? render : () => {}; kitten.step(1 / 60, 1); __vt.tick(1000 / 60); r.render = render;
    const f = {act: kitten.brain.activity, air: kitten.brain.jump ? 1 : 0, root: kitten.brain.elevation, paws: soles()};
    for (const k of ['head', 'chest', 'hips']) { const p = B[k].getWorldPosition(new V()); f[k] = [p.x, p.y, p.z]; }
    return f; };
  const until = (fn, n) => { for (let i = 0; i < n && !fn(); i++) tick(false); };
  kitten.brain.mode = 'idle';
  // (The vacuum: put straight on it, where it stands.)
  if (perch === 'vacuum') { const b = kitten.brain, P = kitten.PERCHES.vacuum; b.pos.set(P.spot.x, 0, P.spot.z); b.elevation = P.top; b.perch = perch; b.perchUntil = 1e9; kitten.setActivity('sit', 1e9); }
  else kitten.jumpTo(perch, () => kitten.setActivity('sit', 1e9), 1e9);
  // (Docked, she'd hop off it by herself: straight down.)
  if (perch === 'vacuum') kitten.jumpDown(() => kitten.setActivity('sit', 1e9));
  else if (part === 'down') { until(() => kitten.brain.perch === perch && !kitten.brain.jump && kitten.brain.activity === 'sit', 4000); until(() => false, 90); kitten.jumpDown(() => kitten.setActivity('sit', 1e9)); }
  // (To just before the last leap of the way: the one that ends where we want.)
  until(() => kitten.brain.activity === 'prejump' && (part === 'down' || kitten.brain.perch === (kitten.PERCHES[perch].via || null)), 4000);
}, [PERCH, PART]);
const first = await page.evaluate(() => { const o = []; for (let i = 0; i < 300 && !kitten.brain.jump; i++) { o.push(tick(false)); } return {o, J: kitten.brain.jump && {from: kitten.brain.jump.from, to: kitten.brain.jump.to, h: Math.atan2(kitten.brain.jump.to.x - kitten.brain.jump.from.x, kitten.brain.jump.to.z - kitten.brain.jump.from.z)}}; });
const frames = [...first.o]; const start = frames.length - 1;
if (STRIP) { fs.rmSync(DIR, {recursive: true, force: true}); fs.mkdirSync(DIR, {recursive: true}); }
let shots = 0, landed = 0;
for (let i = 0; i < 160 && (landed < 26); i++) {
  const draw = STRIP && i % EVERY === 0;
  if (draw) await page.evaluate(([h, side]) => { const w = kitten.view, r = kitten.cat.root.position; w.mode = 'free';
    for (const o of [w, w.goal]) { o.focus.set(r.x + Math.sin(h) * .15, r.y + (side < 0 ? .12 : .3), r.z + Math.cos(h) * .15); Object.assign(o, {yaw: h - Math.PI / 2 * side, pitch: .04, dist: 3.6}); } w.cut = 0; w.lift = 0; }, [first.J.h, SIDE]);
  const f = await page.evaluate(d => tick(d), draw); frames.push(f);
  if (!f.air) landed++;
  if (draw) await page.screenshot({path: `${DIR}/${String(shots++).padStart(3, '0')}.png`});
}
await close();
if (STRIP) {
  // (OUT ending in .mp4: a clip at her real speed instead of a strip.)
  if (OUT.endsWith('.mp4')) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(60 / EVERY), '-i', `${DIR}/%03d.png`, '-vf', 'crop=390:294:15:65', '-pix_fmt', 'yuv420p', OUT]);
  else {
    const cols = 6;
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', `${DIR}/%03d.png`, '-vf', `crop=390:295:15:65,scale=320:-1,tile=${cols}x${Math.ceil(shots / cols)}`, '-frames:v', '1', OUT]);
  }
  fs.rmSync(DIR, {recursive: true, force: true}); console.log('wrote', OUT);
}
if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(frames));
// The numbers.
const dt = 1 / 60, G = 32, end = frames.findIndex((f, i) => i > start && !f.air), acc = (k, i, g = 0) => { const [a, b, c] = [frames[i - 2][k], frames[i - 1][k], frames[i][k]]; return Math.hypot(...[0, 1, 2].map(j => (c[j] - 2 * b[j] + a[j]) / dt / dt + (j === 1 ? g : 0))); };
const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const rest0 = frames[start].paws, y0 = frames[start].root, y1 = frames.at(-1).root, up = y1 - y0;
// (A paw has left once it's 5 cm over what she jumped from, and is down once
// it comes to within 3 cm of what she lands on. For a jump up it has to have
// been over it first.)
const P4 = ['LF', 'RF', 'LH', 'RH'], after = i => i > start;
const off = Object.fromEntries(P4.map(k => [k, frames.findIndex((f, i) => after(i) && Math.abs(f.paws[k][1] - y0) > .05) - start]));
const on = Object.fromEntries(P4.map(k => { let over = false; return [k, frames.findIndex((f, i) => { if (!after(i)) return false; const h = f.paws[k][1] - y1; if (h > .05) over = true; return over && h <= .03; }) - start]; }));
const lastOff = Math.max(...Object.values(off)), firstOn = Math.min(...Object.values(on));
const worst = (k, a, b, g) => { let w = 0; for (let i = a; i < b; i++) w = Math.max(w, acc(k, i, g)); return w.toFixed(0).padStart(4); };
const bodyUp = frames.findIndex((f, i) => i >= start && f.hips[1] - frames[start - 2].hips[1] > .03) - start;
console.log(`${PERCH} ${PART}: ${up.toFixed(2)} high, in the air by the app's count ${((end - start) * dt).toFixed(2)} s`);
console.log(`paws leave (frames after the jump starts): ${JSON.stringify(off)}; hips up at ${bodyUp}. Paws touch down: ${JSON.stringify(on)}`);
let slide = 0; for (const k of ['LH', 'RH']) for (let i = start + 1; i < start + off[k]; i++) slide = Math.max(slide, D(frames[i].paws[k], rest0[k]));
let slide1 = 0; for (const k of ['LF', 'RF', 'LH', 'RH']) for (let i = start + on[k] + 1; i < Math.min(frames.length, start + on[k] + 6); i++) slide1 = Math.max(slide1, D(frames[i].paws[k], frames[start + on[k]].paws[k]));
console.log(`hind paws slide while pushing ${(slide * 100).toFixed(1)} cm; paws slide in the 5 frames after touching down ${(slide1 * 100).toFixed(1)} cm`);
for (const k of ['head', 'chest', 'hips']) console.log(`  ${k.padEnd(5)} push ${worst(k, start - 3, start + lastOff + 2, 0)}  flight, gravity off ${worst(k, start + lastOff + 2, start + firstOn, G)}  landing ${worst(k, start + firstOn, frames.length, 0)} m/s2`);
