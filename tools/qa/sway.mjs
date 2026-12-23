// Her fur's swing (phase 22, swayFur in real-cat.js), in numbers: how far the
// tip of a ruff-length hair moves (cm) at her chest, hips and tail while she
// stands, walks, turns back, runs, jumps up and rests. No pictures: half a minute.
//   node tools/qa/sway.mjs
import {open} from './lib.mjs';
const {page, step, close} = await open({seed: +(process.env.SEED || 777), flags: '&fur=phone' + (process.env.FLAGS || '')});
await page.evaluate(() => { const c = kitten.cat, was = c.swayFur; window.sw = []; window.swY = []; c.swayFur = function (dt) { was.call(this, dt); sw.push(this.furUniforms.furSway.value.map(v => v.length() * 100)); swY.push([kitten.brain.elevation, this.furUniforms.furSway.value[0].y * 100]); }; });
const go = (x, z, run = false) => page.evaluate(([x, z, run]) => { const V = kitten.cat.root.position.constructor; kitten.walkTo(new V(x, 0, z), () => kitten.setActivity('idle', 1e9), run, true); }, [x, z, run]);
const read = async what => { const r = await page.evaluate(() => { const a = sw.splice(0), of = i => a.map(v => v[i]); return {most: [0, 1, 2].map(i => Math.max(...of(i))), last: a.at(-1), ok: a.flat().every(Number.isFinite)}; }); const f = v => v.map(x => x.toFixed(2)).join(' / '); console.log(what.padEnd(14), 'most', f(r.most), '  at the end', f(r.last)); return r; };
await page.evaluate(() => { const B = kitten.brain; B.mode = 'idle'; B.pos.set(.9, 0, -1.3); B.heading = -Math.PI / 2; kitten.setActivity('idle', 1e9); });
const S = 1 / 30, all = {};
await step(60, S); await page.evaluate(() => sw.splice(0)); await step(45, S); all.stand = await read('standing');
await go(-1.2, -1.3); await step(60, S); all.walk = await read('walking'); await go(.9, -1.2); await step(75, S); all.turn = await read('turning back');
await go(-2.4, .8, true); await step(60, S); all.run = await read('running'); await step(120, S); all.rest = await read('coming to rest');
await page.evaluate(() => { kitten.brain.pos.x += 3; }); await step(2, S); all.moved = await read('moved in one go');
// (Up on the mantel and down: her fur must go on down as she lands.)
await page.evaluate(() => { swY.length = 0; kitten.jumpTo('mantel', () => kitten.setActivity('sit', .4, () => kitten.jumpDown(() => kitten.setActivity('sit', 1e9))), 1e9); });
await step(+(process.env.JUMP || 260), S); all.jump = await read('jump up, down');
const land = await page.evaluate(() => { const i = swY.findLastIndex((v, k) => k && v[0] < .02 && swY[k - 1][0] >= .02); return i < 0 ? null : {top: Math.max(...swY.map(v => v[0])), dip: Math.min(...swY.slice(i, i + 8).map(v => v[1]))}; });
console.log('landing', JSON.stringify(land));
const pass = [['numbers are all finite', Object.values(all).every(r => r.ok)], ['still while standing, tail aside: she flicks it (under .2)', Math.max(...all.stand.most.slice(0, 2)) < .2], ['moves walking (over .4)', all.walk.most[0] > .4],
  ['more on the run than walking', all.run.most[0] > all.walk.most[0]], ['never past 4', Object.values(all).every(r => Math.max(...r.most) <= 4)], ['settled at rest (under .4)', Math.max(...all.rest.last) < .4], ['dips as she lands (over .5 down)', !!land && land.dip < -.5], ['no swing from a room change', Math.max(...all.moved.most) < 1]];
for (const [w, ok] of pass) console.log(ok ? 'PASS' : 'FAIL', w);
await close();
