// Phase 22, her coat on a phone: the same stills and the same clip every
// run, for before/after. She walks past the study's bright window, turns and
// comes back (same seed, same steps: the pose matches frame for frame).
//   LAYERS=9 node tools/qa/fur.mjs     (a phone's full fur; LAYERS=6: quality 2 and 3, a less sharp picture too)
//   OUT=qa-out/fur TAG=before  ->  <TAG>-<LAYERS>-side.png, -front.png, -front34.png, -away.png, -rear.png, -root.png, -tail.png, -face.png, -face34.png, -faceside.png, -walk.mp4
// A phone's screen (390 x 844, three times sharp), the app's own sharpness
// for that quality step. CLIP=0: stills only. SEC, FPS (8 s at 20).
// SHOTS=side,front34: only those stills (half a minute). FLAGS: extra page flags. About 2 min; the clip is most of it.
import {open} from './lib.mjs';
import fs from 'node:fs'; import path from 'node:path'; import {execFileSync} from 'node:child_process';
const LAYERS = +(process.env.LAYERS || 9), OUT = path.resolve(process.env.OUT || 'qa-out/fur'), TAG = process.env.TAG || 'now';
const SEC = +(process.env.SEC || 8), FPS = +(process.env.FPS || 20), name = s => `${OUT}/${TAG}-${LAYERS}-${s}`;
fs.mkdirSync(OUT, {recursive: true});
const {page, step, close} = await open({seed: +(process.env.SEED || 777), width: 390, height: 844, dpr: 3, flags: '&fur=phone' + (process.env.FLAGS || '')});
await page.evaluate(() => document.querySelectorAll('body *').forEach(e => { if (!e.querySelector('canvas') && e.tagName !== 'CANVAS') e.style.visibility = 'hidden'; }));
// (Quality 2: two thirds of the layers and a picture 1.5 times sharp, as app.js sets it.)
const set = await page.evaluate(n => { const r = kitten.renderer, c = kitten.cat; if (n < c.furLook.full) { c.furLayers(n / c.furLook.full); r.setPixelRatio(1.5); }
  return {layers: c.furLook.g.instanceCount, sharp: r.getPixelRatio()}; }, LAYERS);
console.log('fur layers', set.layers, 'sharpness', set.sharp);
// (FUR=0: her coat hidden, the model underneath, for telling a fault in her shape from one in her fur.)
if (process.env.FUR === '0') await page.evaluate(() => { kitten.cat.fur.visible = false; });
// (EVAL: something to change first, e.g. 'kitten.cat.skinned.receiveShadow = false'.)
if (process.env.EVAL) await page.evaluate(process.env.EVAL);
const WALK = {from: [.9, -1.3], to: [-1.2, -1.3], back: [.5, -1.2]};
await page.evaluate(W => { const B = kitten.brain, V = kitten.cat.root.position.constructor; B.mode = 'idle'; B.pos.set(W.from[0], 0, W.from[1]); B.heading = -Math.PI / 2;
  window.furGo = () => kitten.walkTo(new V(W.to[0], 0, W.to[1]), () => kitten.walkTo(new V(W.back[0], 0, W.back[1]), () => kitten.setActivity('sit', 1e9), false, true), false, true); }, WALK);
await step(40);
await page.evaluate(() => furGo());
// A still from a camera of our own (the app's camera keeps inside its limits):
// yaw round her from straight ahead, pitch up, dist away; one sixtieth of a second passes.
const only = process.env.SHOTS?.split(','); // SHOTS=side,front34: those stills only
const still = async (s, v) => { if (only && !only.includes(s)) return; await shot(v); await page.screenshot({path: name(s) + '.png'}); };
const shot = v => page.evaluate(v => { const r = kitten.renderer, draw = r.render;
  r.render = (sc, c) => { c.position.set(v.focus[0] + Math.sin(v.yaw) * Math.cos(v.pitch) * v.dist, v.focus[1] + Math.sin(v.pitch) * v.dist, v.focus[2] + Math.cos(v.yaw) * Math.cos(v.pitch) * v.dist); c.lookAt(...v.focus); c.updateMatrixWorld(); draw.call(r, sc, c); };
  try { kitten.step(v.dt || 1 / 60); __vt.tick((v.dt || 1 / 60) * 1000); } finally { r.render = draw; } }, v);
const at = () => page.evaluate(() => { const r = kitten.cat.root.position; return {x: r.x, y: r.y, z: r.z, h: kitten.brain.heading}; });
// Stills, mid-stride on the pale floor in the window's light.
await step(Math.round(1.4 * 20));
{
  const p = await at(), f = d => [p.x + Math.sin(p.h) * d, .27, p.z + Math.cos(p.h) * d], dist = +(process.env.DIST || 5);
  console.log('stills at', p.x.toFixed(2), p.z.toFixed(2), 'heading', p.h.toFixed(2));
  await still('side', {focus: f(.02), yaw: p.h + Math.PI / 2, pitch: .1, dist});
  await still('front', {focus: f(.1), yaw: p.h, pitch: .16, dist: dist * .64});
  await still('front34', {focus: f(.05), yaw: p.h + .7, pitch: .14, dist: dist * .88});
  // (Walking away, seen from above: her tail against the pale floor, as in Merlin's screenshot.)
  await still('away', {focus: f(-.15), yaw: p.h + Math.PI - .6, pitch: .5, dist: dist * .8});
  // (From straight behind and a little above: where her tail leaves her rump, and the plume against the floor.)
  await still('rear', {focus: f(-.25), yaw: p.h + Math.PI, pitch: .68, dist: dist * .6});
  await still('root', {focus: f(-.3), yaw: p.h + Math.PI + .35, pitch: .3, dist: dist * .3});
  await still('tail', {focus: f(-.42), yaw: p.h + Math.PI / 2 + .5, pitch: .55, dist: dist * .48});
  // (Her face, close: whiskers, eyes, muzzle.)
  const h = await page.evaluate(() => { const v = kitten.cat.headCenter(); return [v.x, v.y, v.z]; });
  await still('face', {focus: h, yaw: p.h + .12, pitch: .06, dist: dist * .3});
  await still('face34', {focus: h, yaw: p.h + .75, pitch: .06, dist: dist * .3});
  await still('faceside', {focus: h, yaw: p.h + 1.45, pitch: .06, dist: dist * .34});
}
if (process.env.CLIP !== '0') {
  const DIR = name('walk') + '.frames';
  fs.rmSync(DIR, {recursive: true, force: true}); fs.mkdirSync(DIR, {recursive: true});
  for (let i = 0; i < SEC * FPS; i++) {
    // (The camera keeps beside her, looking toward the window's wall.)
    const p = await at();
    await shot({focus: [p.x, .3, p.z], yaw: .2, pitch: .13, dist: 5.6, dt: 1 / FPS});
    await page.screenshot({path: `${DIR}/${String(i).padStart(4, '0')}.png`});
  }
  // (Half size: a phone's own points, a file small enough to send.)
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${DIR}/%04d.png`, '-pix_fmt', 'yuv420p', '-crf', '18', '-vf', 'scale=780:-2', name('walk') + '.mp4']);
  fs.rmSync(DIR, {recursive: true, force: true});
}
await close();
console.log('wrote', OUT);
