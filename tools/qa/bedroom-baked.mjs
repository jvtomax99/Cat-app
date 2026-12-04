// The baked bedroom (docs/bedroom-baked-plan.md, session 2): the app's
// bedroom, seen from the Blender stills' camera (tools/blender/bedroom.py),
// by day and by night, next to Blender's own "what the phone will show"
// pictures (qa-out/bedroom-blender/phone-day.png, -night.png) when they're
// there; and how much the baked room adds to the download.
//   node tools/qa/bedroom-baked.mjs      (OUT; FLAGS=&bakedroom=0 for the code-built room)
import {open} from './lib.mjs'; import fs from 'node:fs';
const OUT = process.env.OUT || 'qa-out/bedroom-baked';
fs.mkdirSync(OUT, {recursive: true});
const {page, step, close} = await open({seed: 3, width: 960, height: 640, flags: process.env.FLAGS || ''});
page.on('pageerror', e => console.log('pageerror', String(e)));
page.on('console', m => { if (m.type() === 'error') console.log('console', m.text()); });
await page.evaluate(() => kitten.goTo('bedroom'));
await step(2);
console.log('baked', await page.evaluate(() => kitten.hall.bedroom.bakedReady ?? 'off'));
for (const night of [false, true]) {
  await page.evaluate(n => kitten.setNight(n), night);
  await step(60);
  // (Blender's camera: hall frame, heights above the bedroom's floor; 87 degrees across.)
  const png = await page.evaluate(() => {
    const r = kitten.renderer, cam = kitten.camera.clone(), U = kitten.hall.up;
    let scene = kitten.cat.root; while (scene.parent) scene = scene.parent;
    const w = 960, h = 640;
    cam.aspect = w / h; cam.fov = 2 * Math.atan(Math.tan(Math.atan(18 / 19)) / (w / h)) * 180 / Math.PI;
    cam.position.set(-6.75, U + 4.4, -1.0); cam.lookAt(2.6, U + 2.3, -12.6); cam.updateProjectionMatrix();
    cam.layers.enableAll();
    r.render(scene, cam);
    return r.domElement.toDataURL('image/png');
  });
  fs.writeFileSync(`${OUT}/${night ? 'night' : 'day'}.png`, Buffer.from(png.split(',')[1], 'base64'));
  console.log('wrote', `${OUT}/${night ? 'night' : 'day'}.png`);
}
await close();
const size = f => fs.existsSync(f) ? fs.statSync(f).size : 0;
const files = ['dist/assets/models/bedroom.glb', 'dist/assets/textures/bedroom-light-day.webp', 'dist/assets/textures/bedroom-light-night.webp', 'dist/assets/textures/bedroom-painting.webp'];
for (const f of files) console.log(f, (size(f) / 1024).toFixed(0), 'KB');
console.log('download added', (files.reduce((a, f) => a + size(f), 0) / 1048576).toFixed(2), 'MB (limit 3)');
