// How she rests where the ground isn't flat: on the hall's stairs (a step
// half way up, facing down) and on the robot vacuum. A still from each side,
// the front and above per pose, one sheet per spot, and numbers: how far each
// paw's sole is over (or in, below 0) what is under it, how far her belly and
// haunches hang over or sink into it, and the worst leg stretch.
//   node tools/qa/rest-spots.mjs    (SPOT=stairs|vacuum, POSES=sit,loaf,lick,sleep, STEP=5, OUT, FLAGS, SHOTS=0,
//   REAL=1 POSES=sit: she walks up the stairs and settles by herself, SEED)
import {open} from './lib.mjs';
import fs from 'node:fs'; import path from 'node:path'; import {execFileSync} from 'node:child_process';
const SPOT = process.env.SPOT || 'stairs', POSES = (process.env.POSES || 'sit,loaf,lick,sleep').split(','), STEP = +(process.env.STEP || 5);
const OUT = path.resolve(process.env.OUT || `qa-out/rest-${SPOT}.png`), DIR = OUT + '.frames', SHOTS = process.env.SHOTS !== '0';
fs.rmSync(DIR, {recursive: true, force: true}); fs.mkdirSync(DIR, {recursive: true});
const {page, step, look, close} = await open({seed: +(process.env.SEED || 7), width: 420, height: 360, kitchen: SPOT === 'vacuum', flags: (process.env.FLAGS || '') + '&intro=0'});
await page.evaluate(([spot, i, real]) => {
  window.REAL = real;
  // (Her own update again, with the pose we want whatever she'd do herself.)
  const m = kitten.cat.motion, u = m.update.bind(m);
  kitten.cat.update = (dt, t, ctl) => { window.ctl = ctl; u(dt, t, {...ctl, ...(window.REAL ? {} : {pose: spot === 'stairs' ? ctl.pose : window.POSE || 'stand', groom: false, swat: 0})}); };
  const B = kitten.brain; B.mode = 'idle'; B.target = null; B.after = null;
  if (spot === 'stairs') {
    kitten.goTo('hall');
    // (`REAL=1`: she walks there herself, stairSit in the app.)
    if (window.REAL) { kitten.stairSit(); return; }
    const p = kitten.hall.treadSpot(i); kitten.__spot = p; B.pos.set(p.x, 0, p.z); B.elevation = p.y; B.heading = -Math.PI / 2;
  } else {
    const P = kitten.PERCHES.vacuum, home = B.pos.clone(); B.pos.copy(home); B.elevation = P.top; B.perch = 'vacuum'; B.perchUntil = 1e9;
    // (Out on the floor and standing still, not at its dock.)
    kitten.kitchen.vacuum.position.set(home.x, 0, home.z); kitten.kitchen.vac.state = 'paused'; kitten.kitchen.vac.heading = 0;
  }
}, [SPOT, STEP, !!process.env.REAL]);
if (process.env.REAL) await step(400);
let n = 0;
for (const pose of POSES) {
  if (!process.env.REAL) await page.evaluate(([p, spot]) => { window.POSE = p; kitten.brain.faceAt = null; kitten.setActivity(p === 'sleep' ? 'catnap' : p === 'lick' ? 'sit' : p, 1e9); }, [pose, SPOT]);
  if (!process.env.REAL) await step(80);
  const r = await page.evaluate(() => {
    const c = kitten.cat, V = c.root.position.constructor, B = kitten.brain, g = ctl.ground || (() => B.elevation), o = {};
    ['RF', 'LF', 'RH', 'LH'].forEach((k, i) => { const p = c.legs[i].sole.getWorldPosition(new V()); o[k] = ((p.y - g(p.x, p.z)) * 100).toFixed(1); });
    for (const k of ['hips', 'chest', 'head']) { const p = c.bones[k].getWorldPosition(new V()); o[k] = ((p.y - g(p.x, p.z)) * 100).toFixed(1); }
    // (Where she touches down: her skin within 4 cm of the lowest, ahead of
    // her root and behind it.)
    { const R = c.motion.rig, v = new V(); let a = 9, b = -9; R.mesh.skeleton.update(); for (const i of [...R.bodySamples, ...Object.values(R.pawSamples).flat()]) { v.fromBufferAttribute(R.mesh.geometry.attributes.position, i); R.mesh.applyBoneTransform(i, v); v.applyMatrix4(R.mesh.matrixWorld); const y = v.y - g(v.x, v.z); c.root.worldToLocal(v); if (y < .04) { a = Math.min(a, v.z); b = Math.max(b, v.z); } } o.touch = `${(a * 100).toFixed(0)}..${(b * 100).toFixed(0)}`; }
    o.stretch = (Math.max(...Object.values(c.motion.rig.legs).map(L => L.reachShort || 0)) * 100).toFixed(1); o.lift = ((c.motion.rig.lift || 0) * 100).toFixed(1);
    return {o, at: [B.pos.x, B.elevation, B.pos.z], h: B.heading, a: B.activity, perch: B.perch, slope: B.slope};
  });
  console.log(SPOT, pose, r.a, r.perch || '', 'over the ground (cm):', JSON.stringify(r.o), 'slope', (r.slope || 0).toFixed(2), 'at', r.at.map(v => v.toFixed(2)).join(','));
  if (SHOTS) for (const [yaw, pitch] of [[r.h - Math.PI / 2, .1], [r.h + Math.PI / 2, .1], [r.h + .6, .25], [r.h, 1.1]]) {
    await look({focus: [r.at[0] - Math.sin(r.h) * .15, r.at[1] + .25, r.at[2] - Math.cos(r.h) * .15], yaw, pitch, dist: 3.4});
    await page.screenshot({path: `${DIR}/${String(n++).padStart(2, '0')}.png`});
  }
}
await close();
if (SHOTS) { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', `${DIR}/%02d.png`, '-vf', `tile=4x${POSES.length}`, '-frames:v', '1', OUT]); console.log('wrote', OUT); }
fs.rmSync(DIR, {recursive: true, force: true});
