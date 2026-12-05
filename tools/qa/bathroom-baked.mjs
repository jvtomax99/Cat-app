// The baked bathroom (docs/bathroom-baked-plan.md, session 2): the app's
// bathroom, seen from the Blender stills' camera (tools/blender/bathroom.py),
// by day and by night, to set beside Blender's phone-day.png, phone-night.png
// (qa-out/bathroom-blender/); what the baked room adds to the download.
//   node tools/qa/bathroom-baked.mjs      (OUT; FLAGS=&bakedroom=0 for the code-built room)
import {open} from './lib.mjs'; import fs from 'node:fs';
const OUT = process.env.OUT || 'qa-out/bathroom-baked';
fs.mkdirSync(OUT, {recursive: true});
const {page, step, close} = await open({seed: 3, width: 960, height: 640, flags: process.env.FLAGS || ''});
page.on('pageerror', e => console.log('pageerror', String(e)));
page.on('console', m => { if (m.type() === 'error') console.log('console', m.text()); });
await page.evaluate(() => kitten.goTo('bathroom'));
await step(2);
console.log('baked', await page.evaluate(async () => await kitten.hall.bathroom.bakedReady ?? 'off'));
for (const night of [false, true]) {
  await page.evaluate(n => kitten.setNight(n), night);
  await step(60);
  // (Blender's camera: hall frame, heights above the bathroom's floor; lens 14 on 36 across.)
  const png = await page.evaluate(() => {
    const r = kitten.renderer, cam = kitten.camera.clone(), U = kitten.hall.up;
    let scene = kitten.cat.root; while (scene.parent) scene = scene.parent;
    const w = 960, h = 640;
    cam.aspect = w / h; cam.fov = 2 * Math.atan(Math.tan(Math.atan(18 / 14)) / (w / h)) * 180 / Math.PI;
    cam.position.set(10.6, U + 4.8, -.7); cam.lookAt(12.9, U + 2.6, -9.9); cam.updateProjectionMatrix();
    cam.layers.enableAll();
    r.render(scene, cam);
    return r.domElement.toDataURL('image/png');
  });
  fs.writeFileSync(`${OUT}/${night ? 'night' : 'day'}.png`, Buffer.from(png.split(',')[1], 'base64'));
  console.log('wrote', `${OUT}/${night ? 'night' : 'day'}.png`);
}
await close();
const size = f => fs.existsSync(f) ? fs.statSync(f).size : 0;
const files = ['dist/assets/models/bathroom.glb', 'dist/assets/textures/bathroom-light-day.webp', 'dist/assets/textures/bathroom-light-night.webp', 'dist/assets/textures/stone-cream.webp', 'dist/assets/textures/stone-cream-normal.webp'];
for (const f of files) console.log(f, (size(f) / 1024).toFixed(0), 'KB');
console.log('download added', (files.reduce((a, f) => a + size(f), 0) / 1048576).toFixed(2), 'MB (limit 3)');
