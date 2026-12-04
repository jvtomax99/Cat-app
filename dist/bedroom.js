// Mochi's bedroom (phase 21, step 3): over the kitchen, through the
// landing's door. A big bed against the east wall with a bench at its foot
// and a painting over it, a window seat in the north wall between linen
// curtains, a walnut armoire, a dresser with a mirror, a leather lounge
// chair and a stone side table, a big cream rug, a fig. (The look: Merlin's
// reference picture, 2026-12-03: cream plaster, walnut, cognac leather,
// bronze window bars.)
// The bathroom's door (phase 21 step 4: bathroom.js) is in the east wall,
// over the study's doorway.
//
// Part of the hall's place, as the landing is (the hall's upper floor):
// `Hall` builds it and adds its group to its own, in the hall's frame (x
// along the kitchen's wall, -7 west to 7 east; z from the hall's back wall,
// 0, so the bedroom runs from -.45, the kitchen's wall's far side, to
// -16.45, over the kitchen's window wall). Heights here are above the
// bedroom's floor; the hall adds its upper floor's height (`up`, 10).
import * as THREE from 'three';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {canvasTexture, roundedBox} from './room.js';
import {B} from './bedroom-plan.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/meshopt_decoder.module.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Photo textures (Poly Haven, CC0; recoloured to the reference picture:
// CREDITS.md), each with its bump map where it has one. Loaded once, shared.
const loader = new THREE.TextureLoader(), texCache = {};
function photo(name, repeat = 1, color = true) {
  const t = loader.load(`assets/textures/${name}.webp`);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  const [rx, ry = rx] = [repeat].flat();
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4;
  return t;
}
function fabric(name, repeat, {color = '#ffffff', roughness = 1, bump = .6, normal = true, side} = {}) {
  const m = new THREE.MeshStandardMaterial({map: photo(name, repeat), color, roughness});
  if (normal) { m.normalMap = photo(name + '-normal', repeat, false); m.normalScale.set(bump, bump); }
  if (side) m.side = side;
  return m;
}
// A plane's texture coordinates in world units (one tile every `tile`), so
// a texture keeps its size on panels of any size.
function worldUV(geo, w, h, tile) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * h / tile); return geo; }
const rand = (a, b) => a + Math.random() * (b - a);

// The plan (hall frame): in bedroom-plan.js, shared with the Blender build
// (tools/blender/bedroom.py).
export {B};
const D = B.door, d0 = D.x - D.w / 2, d1 = D.x + D.w / 2;
// Where she may walk: her centre .65 from the walls; the lane through the
// doorway; what stands on the floor, kept clear (each with its own margin).
const FLOOR = {x0: B.west + .7, x1: B.east - .7, z0: B.north + .7, z1: B.south - .65};
const LANE = {x0: D.x - .15, x1: D.x + .15, z0: FLOOR.z1 - .05, z1: .75};
const grow = (x0, x1, z0, z1, m) => ({x0: x0 - m, x1: x1 + m, z0: z0 - m, z1: z1 + m});
const KEEP = [
  grow(B.bed.x0, B.east, B.bed.z0, B.bed.z1, .65),
  grow(B.tableX, B.east, B.tables[0][0], B.tables[0][1], .55), grow(B.tableX, B.east, B.tables[1][0], B.tables[1][1], .55),
  grow(B.wardrobe.x0, B.east, B.wardrobe.z0, B.south, .65),
  grow(B.dresser.x0, B.dresser.x1, B.dresser.z0, B.south, .6),
  grow(B.bench.x0, B.bed.x0, B.bench.z0, B.bench.z1, .6),
  grow(B.west, B.chair.x1, B.chair.z0, B.chair.z1, .65),
  grow(B.side.x - B.side.r, B.side.x + B.side.r, B.side.z - B.side.r, B.side.z + B.side.r, .45),
  grow(B.seat.x0, B.seat.x1, B.north, B.seat.z1, .65),
  grow(B.plant.x - .55, B.plant.x + .55, B.plant.z - .55, B.plant.z + .55, .5),
  // (The door's leaf, open against the jamb.)
  grow(d1 - .2, d1 + .05, -2.6, B.south, .4),
];
const inside = (p, r, e = 0) => p.x > r.x0 + e && p.x < r.x1 - e && p.z > r.z0 + e && p.z < r.z1 - e;
// Does the straight walk from a to b cut through a kept-clear patch?
function blocked(a, b) {
  for (const r of KEEP) {
    let t0 = 0, t1 = 1;
    const dx = b.x - a.x, dz = b.z - a.z, e = .01;
    const clip = (p, q) => { if (Math.abs(p) < 1e-9) return q >= 0; const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } return true; };
    if (clip(-dx, a.x - (r.x0 + e)) && clip(dx, (r.x1 - e) - a.x) && clip(-dz, a.z - (r.z0 + e)) && clip(dz, (r.z1 - e) - a.z) && t1 - t0 > 1e-6) return true;
  }
  return false;
}
// The corners to walk round (just outside each patch, on her floor).
const CORNERS = KEEP.flatMap(r => [[r.x0 - .03, r.z0 - .03], [r.x1 + .03, r.z0 - .03], [r.x1 + .03, r.z1 + .03], [r.x0 - .03, r.z1 + .03]])
  .map(([x, z]) => V(x, 0, z)).filter(p => p.x >= FLOOR.x0 && p.x <= FLOOR.x1 && p.z >= FLOOR.z0 && p.z <= FLOOR.z1 && !KEEP.some(r => inside(p, r)));

// The baked room (docs/bedroom-baked-plan.md; built and lit in Blender:
// tools/blender/bedroom.py, export.py): its pieces' looks by material name,
// [picture, tint], as bedroom.py's. Its light, day and night, comes from two
// lightmaps mixed by `bake.night`; `?bakedroom=0` keeps the code-built room.
const LOOK = {
  wall: ['plaster-cream', '#ebe2d6'], oak: ['oak-bleached', '#ddcdb6'], paint: [null, '#e4dccd'], walnut: ['walnut', '#8d7c6c'],
  duvet: ['linen-cream'], sheet: ['linen-cream', '#fffdf8'], boucle: ['boucle-cream'], throw: ['linen-cream', '#9eab9a'],
  oatmeal: ['linen-cream', '#e6dac6'], curtain: ['linen-cream', '#fffaf1'], rug: ['wool-rug', '#ded1bc'], leather: ['leather-cognac'],
  stone: [null, '#ddd3c2'], alabaster: [null, '#efe3cf'], bronze: [null, '#3b2f27'], brass: [null, '#b08d57'], white: [null, '#f2ede4'],
  art: ['bedroom-painting'], pot: [null, '#b9a993'], leaf: [null, '#5d6b45'],
};
// (How bright the baked light shows; ACES then tones it as the rest.)
const BAKE_EXPOSURE = {day: 1.15, night: 1.35};
const bakedWanted = () => typeof location === 'undefined' || new URLSearchParams(location.search).get('bakedroom') !== '0';

const NIGHT_VIEW = new THREE.Color('#1c2433'), DAY_VIEW = new THREE.Color('#ffffff');

export class Bedroom {
  constructor(hall) {
    this.hall = hall;
    this.group = new THREE.Group();
    this.group.visible = false;
    hall.group.add(this.group);
    this.up = hall.up;
    this.walls = [];
    this.build();
  }

  build() {
    const H = this.hall, M = H.materials, U = this.up;
    // (Linen: the bedding, curtains, seat cushion, throw, tinted each; cream
    // boucle: the headboard, the bench's cushion, the small pillows.)
    const N = this.materials = {
      duvet: fabric('linen-cream', .9, {bump: .35}), sheet: fabric('linen-cream', .9, {color: '#fffdf8', bump: .25}),
      head: fabric('boucle-cream', .7, {bump: .9}), throw: fabric('linen-cream', 1.4, {color: '#9eab9a', bump: .6}), seat: fabric('linen-cream', .9, {color: '#e6dac6', bump: .5}),
      curtain: fabric('linen-cream', 1, {color: '#fffaf1', bump: .3, side: THREE.DoubleSide}),
      rug: fabric('wool-rug', [7, 5.2], {color: '#ded1bc', bump: 1}), rugEdge: new THREE.MeshStandardMaterial({color: '#c6b598', roughness: 1}),
      wall: fabric('plaster-cream', 1, {color: '#ebe2d6', roughness: .95, bump: .3}),
      paint: new THREE.MeshStandardMaterial({color: '#e4dccd', roughness: .55}),
      // (Warmer and lighter than the hall's walnut: the picture's old brown furniture.)
      walnut: new THREE.MeshStandardMaterial({map: photo('walnut'), color: '#8d7c6c', roughness: .42}),
      leather: fabric('leather-cognac', .8, {roughness: .5, bump: .5}),
      stone: new THREE.MeshStandardMaterial({map: canvasTexture(128, 128, drawStone), roughness: .8}),
      bronze: new THREE.MeshStandardMaterial({color: '#3b2f27', roughness: .5, metalness: .35}),
      art: new THREE.MeshStandardMaterial({map: canvasTexture(512, 256, drawArt), roughness: .95}),
    };
    const g = this.group;
    const batch = (mat, opts) => { const b = H.batch(mat, opts); const done = b.done; b.done = () => { const m = done(); if (m) g.add(m); return m; }; return b; };
    const add = (geo, mat, x, y, z, parent = g, cast = true) => { const m = H.mesh(geo, mat, parent, {cast}); m.position.set(x, y, z); return m; };
    // A wall panel (it hides when the camera swings round behind it).
    const wall = (w, h, x, y, z, ry) => {
      const m = H.mesh(worldUV(new THREE.PlaneGeometry(w, h), w, h, 7), N.wall, g, {cast: false});
      m.position.set(x, U + y, z); m.rotation.y = ry;
      H.walls.push(m); this.walls.push(m);
      return m;
    };
    const T = B.wallH, W = B.window, w0 = W.x - W.w / 2, w1 = W.x + W.w / 2, BD = B.bathDoor, b0 = BD.z - BD.w / 2, b1 = BD.z + BD.w / 2;
    const lx = B.east - B.west, lz = B.south - B.north, mx = (B.west + B.east) / 2, mz = (B.south + B.north) / 2;
    // The floor (oak, as the landing's; the kitchen's ceiling under it) and
    // the doorway's sill.
    // (Paler than the landing's: the picture's bleached oak.)
    N.oak = new THREE.MeshStandardMaterial({map: photo('oak-bleached', [3.4, 4]), color: '#ddcdb6', roughness: .6});
    const oak = batch(N.oak), white = batch(M.white, {cast: false});
    oak.box(B.west, B.east, U - .06, U, B.north, B.south); oak.box(d0, d1, U - .06, U, B.south, 0);
    white.box(B.west, B.east, U - .45, U - .06, B.north, B.south);
    // Walls: the landing's side with its doorway, the window wall, the
    // west wall, the east wall with the bathroom's door.
    this.south = [
      wall(d0 - B.west, T, (B.west + d0) / 2, T / 2, B.south, Math.PI),
      wall(D.w, T - D.h, D.x, (T + D.h) / 2, B.south, Math.PI),
      wall(B.east - d1, T, (d1 + B.east) / 2, T / 2, B.south, Math.PI),
    ];
    this.north = [
      wall(w0 - B.west, T, (B.west + w0) / 2, T / 2, B.north, 0),
      wall(W.w, W.sill, W.x, W.sill / 2, B.north, 0),
      wall(W.w, T - W.sill - W.h, W.x, (T + W.sill + W.h) / 2, B.north, 0),
      wall(B.east - w1, T, (w1 + B.east) / 2, T / 2, B.north, 0),
    ];
    this.west = wall(lz, T, B.west, T / 2, mz, Math.PI / 2);
    this.east = [
      wall(b0 - B.north, T, B.east, T / 2, (B.north + b0) / 2, -Math.PI / 2),
      wall(BD.w, T - BD.h, B.east, (T + BD.h) / 2, BD.z, -Math.PI / 2),
      wall(B.south - b1, T, B.east, T / 2, (b1 + B.south) / 2, -Math.PI / 2),
    ];
    // The doorway's lining, through the wall's thickness, and the skirting.
    white.box(d0 - .08, d0, U, U + D.h, B.south, 0).box(d1, d1 + .08, U, U + D.h, B.south, 0).box(d0 - .08, d1 + .08, U + D.h, U + D.h + .1, B.south, 0);
    const skirt = batch(N.paint, {cast: false});
    skirt.box(B.west, d0, U, U + .16, B.south - .04, B.south).box(d1, B.east, U, U + .16, B.south - .04, B.south);
    skirt.box(B.west, B.west + .04, U, U + .16, B.north, B.south).box(B.east - .04, B.east, U, U + .16, B.north, b0).box(B.east - .04, B.east, U, U + .16, b1, B.south);
    skirt.box(B.west, B.east, U, U + .16, B.north, B.north + .04);
    oak.done(); white.done(); skirt.done();

    this.buildWindow(add);
    this.buildBathDoor(add);
    this.buildBed(add, batch);
    this.buildFurniture(add, batch);
    // A big cream rug, under the bed and out to the chair.
    const R = B.rug, rug = add(new THREE.PlaneGeometry(R.x1 - R.x0 - .5, R.z1 - R.z0 - .5), N.rug, (R.x0 + R.x1) / 2, U + .014, (R.z0 + R.z1) / 2, g, false);
    rug.rotation.x = -Math.PI / 2;
    // (Its plain border, a shade darker.)
    add(new THREE.PlaneGeometry(R.x1 - R.x0, R.z1 - R.z0), N.rugEdge, (R.x0 + R.x1) / 2, U + .01, (R.z0 + R.z1) / 2, g, false).rotation.x = -Math.PI / 2;
    this.buildLight(U);
    // A fig in the corner by the window seat.
    H.buildPlant(B.plant.x, B.plant.z, U); g.add(H.plant);
  }

  // The window over the seat: the day's light in its glass, slim bronze
  // bars, a deep reveal; a linen curtain each side on a bronze rod.
  buildWindow(add) {
    const M = this.hall.materials, N = this.materials, W = B.window, U = this.up, g = new THREE.Group();
    g.position.set(W.x, U, B.north); this.group.add(g);
    // (The view: sea, a headland, an olive tree, the terrace's pots.)
    const view = canvasTexture(512, 512, drawView);
    N.view = new THREE.MeshStandardMaterial({map: view, emissive: '#ffffff', emissiveMap: view, emissiveIntensity: .9, roughness: 1});
    add(new THREE.PlaneGeometry(W.w, W.h), N.view, 0, W.sill + W.h / 2, .02, g, false);
    // (One mesh for the bars, one for the curtains: they hide with the wall.)
    const bars = [], bar = (w, h, d, x, y, z) => bars.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed());
    for (const x of [-W.w / 2, -W.w / 4, 0, W.w / 4, W.w / 2]) bar(.08, W.h, .12, x, W.sill + W.h / 2, .06);
    for (const y of [W.sill, W.sill + W.h * .5, W.sill + W.h]) bar(W.w + .08, .08, .12, 0, y, .06);
    for (const x of [-W.w / 2 - .06, W.w / 2 + .06]) bar(.12, W.h + .2, .3, x, W.sill + W.h / 2, .15);
    bar(W.w + .24, .12, .3, 0, W.sill + W.h + .06, .15);
    const rodY = B.wallH - .55;
    bars.push(new THREE.CylinderGeometry(.045, .045, W.w + 4.2, 8).rotateZ(Math.PI / 2).translate(0, rodY, .32).toNonIndexed());
    g.add(this.hall.mesh(mergeGeometries(bars), N.bronze, g, {cast: false}));
    // The curtains: pleated linen from the rod to just off the floor,
    // clear of the seat's ends.
    const cloth = [];
    for (const s of [-1, 1]) {
      const c = worldUV(new THREE.PlaneGeometry(1.25, rodY - .06, 20, 1), 1.25, rodY - .06, 1.6), p = c.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 15.1) * .07 * (p.getY(i) > 0 ? .7 : 1));
      c.computeVertexNormals();
      cloth.push(c.translate(s * 4.2, (rodY + .06) / 2, .32).toNonIndexed());
    }
    g.add(this.hall.mesh(mergeGeometries(cloth), N.curtain, g, {cast: false}));
    this.window = g;
  }

  // The bathroom's doorway: its white frame on this side (the leaf stands
  // open in the bathroom: bathroom.js).
  buildBathDoor(add) {
    const M = this.hall.materials, BD = B.bathDoor, U = this.up, d = new THREE.Group();
    d.position.set(B.east, U, BD.z); d.rotation.y = -Math.PI / 2; this.group.add(d);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(.14, BD.h + .1, .2), M.white, s * (BD.w / 2 - .07), (BD.h + .1) / 2, .06, d, false);
    add(new THREE.BoxGeometry(BD.w, .14, .2), M.white, 0, BD.h + .03, .06, d, false);
    this.bathDoor = d;
  }

  // The big bed: a low walnut platform, a rounded cream headboard against
  // the east wall, a deep mattress, a cream duvet turned back, four
  // pillows, a sage throw across the foot; a walnut bench with a cream
  // cushion at the foot; a walnut table each side with a lamp (one brass,
  // one alabaster); the painting over the headboard.
  buildBed(add, batch) {
    const H = this.hall, M = H.materials, N = this.materials, U = this.up, Bd = B.bed, g = this.group;
    const mz = (Bd.z0 + Bd.z1) / 2, wz = Bd.z1 - Bd.z0, wood = batch(N.walnut), brass = batch(M.brass), stone = batch(N.stone);
    wood.box(Bd.x0 - .12, Bd.x1 - .2, U + .28, U + .95, Bd.z0 - .12, Bd.z1 + .12);
    wood.box(Bd.x0 + .25, Bd.x1 - .4, U, U + .28, Bd.z0 + .25, Bd.z1 - .25);
    const head = add(roundedBox(.36, 2.6, wz + .5, .17), N.head, B.east - .22, U + 2.3, mz);
    const mat = add(roundedBox(Bd.x1 - Bd.x0 - .35, .6, wz - .1, .12), N.sheet, (Bd.x0 + Bd.x1 - .2) / 2, U + 1.25, mz);
    // The duvet over the foot two thirds, its edge turned back.
    const dx0 = Bd.x0 - .08, dx1 = Bd.x0 + 3.0;
    add(roundedBox(dx1 - dx0, .32, wz + .16, .14), N.duvet, (dx0 + dx1) / 2, U + Bd.top - .16, mz);
    add(roundedBox(.5, .14, wz + .1, .06), N.duvet, dx1 + .1, U + Bd.top - .05, mz).rotation.z = -.2;
    // Four pillows leaning on the headboard.
    for (const [z, x, y, s] of [[mz - 1.25, 6.35, 2.15, 1], [mz + 1.25, 6.35, 2.15, 1], [mz - 1.1, 5.95, 1.95, .85], [mz + 1.1, 5.95, 1.95, .85]]) {
      const p = add(roundedBox(.45 * s, 1.0 * s, 2.1 * s, .2 * s), s < 1 ? N.seat : N.sheet, x, U + y, z);
      p.rotation.z = .35;
    }
    // The throw, across the foot and hanging down each side.
    const thr = batch(N.throw);
    thr.box(Bd.x0 + .3, Bd.x0 + 1.5, U + Bd.top, U + Bd.top + .05, Bd.z0 - .1, Bd.z1 + .1);
    for (const z of [Bd.z0 - .1, Bd.z1 + .05]) thr.box(Bd.x0 + .3, Bd.x0 + 1.5, U + .9, U + Bd.top + .05, z, z + .05);
    thr.done();
    // The bench at the foot: a walnut slab over two broad ends, a cushion.
    const Bn = B.bench, bz = (Bn.z0 + Bn.z1) / 2;
    wood.box(Bn.x0, Bn.x1, U + .78, U + 1.0, Bn.z0, Bn.z1);
    for (const z of [Bn.z0, Bn.z1 - .42]) wood.box(Bn.x0, Bn.x1, U, U + .78, z, z + .42);
    add(roundedBox(Bn.x1 - Bn.x0 - .06, .26, Bn.z1 - Bn.z0 - .1, .11), N.head, (Bn.x0 + Bn.x1) / 2, U + Bn.top - .11, bz);
    // The bedside tables (drawers, brass pulls), each with a lamp (lit in
    // the evening).
    B.tables.forEach(([z0, z1], i) => {
      const tx = (B.tableX + B.east) / 2, tz = (z0 + z1) / 2;
      wood.box(B.tableX - .04, B.east - .05, U + B.tableTop - .1, U + B.tableTop, z0 - .04, z1 + .04);
      wood.box(B.tableX + .03, B.east - .1, U + .3, U + B.tableTop - .1, z0 + .03, z1 - .03);
      for (const z of [z0 + .1, z1 - .1]) wood.box(B.tableX + .1, B.tableX + .2, U, U + .3, z - .05, z + .05);
      for (const y of [.68, 1.2]) brass.box(B.tableX - .03, B.tableX + .03, U + y, U + y + .06, tz - .14, tz + .14);
      const lamp = new THREE.Group(); lamp.position.set(tx, U + B.tableTop, tz); g.add(lamp);
      if (i) { stone.add(new THREE.SphereGeometry(.27, 16, 12).scale(1, 1.15, 1), tx, U + B.tableTop + .3, tz); brass.add(new THREE.CylinderGeometry(.05, .05, .12, 10), tx, U + B.tableTop + .64, tz); }
      else { brass.add(new THREE.CylinderGeometry(.16, .18, .05, 16), tx, U + B.tableTop + .025, tz); brass.add(new THREE.CylinderGeometry(.035, .035, .62, 8), tx, U + B.tableTop + .34, tz); brass.add(new THREE.SphereGeometry(.07, 10, 8), tx, U + B.tableTop + .3, tz); }
      add(new THREE.CylinderGeometry(.24, .34, .46, 18, 1, true), M.shade, 0, .9, 0, lamp, false);
    });
    // The painting over the headboard, on the wall (it hides with it): a
    // pale sea in a slim brass frame.
    const wl = this.east[0], py = 6.1 - (wl.position.y - U), pz = mz - wl.position.z;
    H.mesh(new THREE.BoxGeometry(4.9, 2.6, .06), M.brass, wl, {cast: false}).position.set(pz, py, .03);
    H.mesh(new THREE.PlaneGeometry(4.78, 2.48), N.art, wl, {cast: false}).position.set(pz, py, .07);
    wood.done(); brass.done(); stone.done();
    this.bed = mat; this.headboard = head;
  }

  // The window seat (a built-in bench under the window, an oatmeal
  // cushion); the walnut armoire along the landing's wall; the dresser and
  // its mirror; the leather lounge chair and its stone side table.
  buildFurniture(add, batch) {
    const H = this.hall, M = H.materials, N = this.materials, U = this.up;
    const S = B.seat, Wd = B.wardrobe, Dr = B.dresser, C = B.chair, T = B.side;
    const paint = batch(N.paint), wood = batch(N.walnut), brass = batch(M.brass), stone = batch(N.stone), leaf = batch(M.leaf);
    paint.box(S.x0, S.x1, U, U + S.top - .22, S.z0, S.z1);
    add(roundedBox(S.x1 - S.x0 - .1, .24, S.z1 - S.z0 - .08, .1), N.seat, (S.x0 + S.x1) / 2, U + S.top - .12, (S.z0 + S.z1) / 2);
    add(roundedBox(.8, .8, .25, .12), N.throw, S.x0 + .6, U + S.top + .35, S.z0 + .25).rotation.x = -.2;
    add(roundedBox(.8, .8, .25, .12), N.head, S.x1 - .6, U + S.top + .35, S.z0 + .25).rotation.x = -.2;
    // The armoire: an old walnut press, two pairs of tall panelled doors
    // on a plinth, under a stepped cornice.
    wood.box(Wd.x0, Wd.x1, U + .25, U + Wd.top, Wd.z0 + .02, Wd.z1);
    wood.box(Wd.x0 + .1, Wd.x1, U, U + .25, Wd.z0 + .12, Wd.z1);
    wood.box(Wd.x0 - .08, Wd.x1, U + Wd.top, U + Wd.top + .14, Wd.z0 - .08, Wd.z1);
    wood.box(Wd.x0 - .16, Wd.x1, U + Wd.top + .14, U + Wd.top + .26, Wd.z0 - .16, Wd.z1);
    const n = 4, dw = (Wd.x1 - Wd.x0) / n;
    for (let i = 0; i < n; i++) {
      const x0 = Wd.x0 + i * dw + .14, x1 = Wd.x0 + (i + 1) * dw - .14;
      // (Each panel a raised frame round a field.)
      for (const [y0, y1] of [[.6, 3.5], [3.9, 7.2]]) {
        wood.box(x0, x1, U + y0, U + y1, Wd.z0 - .03, Wd.z0 + .02);
        wood.box(x0 + .14, x1 - .14, U + y0 + .14, U + y1 - .14, Wd.z0 - .06, Wd.z0 - .03);
      }
      brass.add(new THREE.SphereGeometry(.06, 10, 8), i % 2 ? x0 + .02 : x1 - .02, U + 3.7, Wd.z0 - .08);
    }
    // The dresser, against the landing's wall: four drawers, brass pulls.
    wood.box(Dr.x0, Dr.x1, U + .2, U + Dr.top, Dr.z0, Dr.z1);
    for (let i = 0; i < 4; i++) {
      const y = U + .45 + i * .62;
      wood.box(Dr.x0 + .1, Dr.x1 - .1, y, y + .5, Dr.z0 - .03, Dr.z0);
      for (const x of [Dr.x0 + .7, Dr.x1 - .7]) brass.box(x - .12, x + .12, y + .2, y + .3, Dr.z0 - .07, Dr.z0 - .03);
    }
    for (const x of [Dr.x0 + .1, Dr.x1 - .1]) wood.box(x - .05, x + .05, U, U + .2, Dr.z0 + .04, Dr.z0 + .14);
    // Its mirror, on the wall (it hides with the wall).
    const wl = this.south[2], mxc = (Dr.x0 + Dr.x1) / 2, dz = (Dr.z0 + Dr.z1) / 2;
    const frame = H.mesh(new THREE.BoxGeometry(2.0, 2.6, .06), M.brass, wl, {cast: false}); frame.position.set(-(mxc - wl.position.x), 4.6 - (wl.position.y - U), .03);
    const glass = H.mesh(new THREE.PlaneGeometry(1.8, 2.4), M.mirror, wl, {cast: false}); glass.position.set(-(mxc - wl.position.x), 4.6 - (wl.position.y - U), .07);
    // On top: a little brass tray, two books, a stone vase of olive twigs.
    brass.add(new THREE.CylinderGeometry(.35, .35, .04, 20), mxc - .7, U + Dr.top + .02, dz);
    paint.box(mxc - .25, mxc + .35, U + Dr.top, U + Dr.top + .1, dz - .22, dz + .22); stone.box(mxc - .2, mxc + .3, U + Dr.top + .1, U + Dr.top + .18, dz - .2, dz + .2);
    const vx = mxc + .95, vy = U + Dr.top;
    stone.add(new THREE.SphereGeometry(.26, 14, 10).scale(1, 1.1, 1), vx, vy + .27, dz); stone.add(new THREE.CylinderGeometry(.11, .15, .16, 12), vx, vy + .6, dz);
    for (const [rz, rx, len] of [[.3, .15, 1.5], [-.35, -.1, 1.3], [.05, -.3, 1.7], [-.12, .32, 1.1]]) {
      const tip = V(0, len, 0).applyEuler(new THREE.Euler(rx, 0, rz, 'YXZ'));
      wood.add(new THREE.CylinderGeometry(.012, .018, len, 5), vx + tip.x / 2, vy + .62 + tip.y / 2, dz + tip.z / 2, rx, 0, rz);
      for (let k = 2; k <= 6; k++) leaf.add(new THREE.SphereGeometry(.07, 6, 4).scale(1, .35, .5), vx + tip.x * k / 6 + (k % 2 ? .07 : -.07), vy + .62 + tip.y * k / 6, dz + tip.z * k / 6, 0, k, k % 2 ? .6 : -.6);
    }
    // The lounge chair, facing the bed: a chunky walnut frame, a cognac
    // leather seat and back slung between the arms.
    const cz = (C.z0 + C.z1) / 2, cw = C.z1 - C.z0;
    for (const z of [C.z0, C.z1 - .17]) {
      wood.box(C.x1 - .2, C.x1, U, U + 1.55, z, z + .17); wood.box(C.x0 + .25, C.x0 + .45, U, U + 1.75, z, z + .17);
      wood.box(C.x0 + .1, C.x1 + .1, U + 1.5, U + 1.63, z - .04, z + .21); wood.box(C.x0 + .3, C.x1 - .1, U + .5, U + .64, z + .02, z + .15);
    }
    for (const x of [C.x0 + .3, C.x1 - .18]) wood.box(x, x + .12, U + .5, U + .64, C.z0, C.z1);
    const seat = add(roundedBox(1.95, .4, cw - .5, .17), N.leather, (C.x0 + C.x1) / 2 + .15, U + 1.0, cz); seat.rotation.z = .14;
    const back = add(roundedBox(.42, 1.9, cw - .5, .17), N.leather, C.x0 + .6, U + 1.95, cz); back.rotation.z = .38;
    // (Its straps, over the arms.)
    for (const z of [C.z0 - .05, C.z1 - .18]) for (const x of [C.x0 + .9, C.x1 - .7]) add(new THREE.BoxGeometry(.14, .05, .23), N.leather, x, U + 1.655, z + .115, this.group, false);
    // The side table: a clover of travertine columns under a round top; a book.
    for (let k = 0; k < 5; k++) stone.add(new THREE.CylinderGeometry(.21, .21, T.top - .12, 12), T.x + Math.cos(k * 1.2566) * .25, U + (T.top - .12) / 2, T.z + Math.sin(k * 1.2566) * .25);
    stone.add(new THREE.CylinderGeometry(T.r + .04, T.r + .04, .12, 24), T.x, U + T.top - .06, T.z);
    paint.add(new THREE.BoxGeometry(.5, .08, .66), T.x + .02, U + T.top + .04, T.z, 0, .3, 0);
    paint.done(); wood.done(); brass.done(); stone.done(); leaf.done();
  }

  // The light the picture has and real-time light lacks: soft dark under
  // everything that stands on the floor and along the walls' feet (one
  // mesh); the sun through the window, a bright patch of panes on the floor
  // and faint rays (day); the lamps' warm glow on the wall behind them
  // (night).
  buildLight(U) {
    const g = this.group, Bd = B.bed, blob = canvasTexture(128, 128, drawBlob);
    const pieces = [], under = (x0, x1, z0, z1, grow = .35) => {
      const w = x1 - x0 + 2 * grow, d = z1 - z0 + 2 * grow;
      pieces.push(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2).toNonIndexed());
    };
    under(Bd.x0 - .15, B.east, Bd.z0 - .25, Bd.z1 + .25, .55);
    for (const [z0, z1] of B.tables) under(B.tableX, B.east, z0, z1, .3);
    under(B.bench.x0, B.bench.x1, B.bench.z0, B.bench.z1, .3);
    under(B.chair.x0, B.chair.x1, B.chair.z0, B.chair.z1, .4);
    under(B.side.x - B.side.r, B.side.x + B.side.r, B.side.z - B.side.r, B.side.z + B.side.r, .25);
    under(B.wardrobe.x0, B.wardrobe.x1, B.wardrobe.z0, B.south, .45);
    under(B.dresser.x0, B.dresser.x1, B.dresser.z0, B.south, .35);
    under(B.seat.x0, B.seat.x1, B.seat.z0, B.seat.z1, .4);
    under(B.plant.x - .4, B.plant.x + .4, B.plant.z - .4, B.plant.z + .4, .3);
    // (The walls' feet: long soft strips centred on each wall; the corners get both.)
    under(B.west, B.east, B.north, B.north, .7); under(B.west, B.east, B.south, B.south, .7);
    under(B.west, B.west, B.north, B.south, .7); under(B.east, B.east, B.north, B.south, .7);
    const shade = new THREE.Mesh(mergeGeometries(pieces), new THREE.MeshBasicMaterial({color: '#2a1a0c', alphaMap: blob, transparent: true, opacity: .62, depthWrite: false}));
    shade.position.y = U + .03; shade.renderOrder = 1; g.add(shade);
    // The sun's patch: the window's panes thrown long across the seat's
    // front and the floor, and three faint rays down to it.
    const W = B.window;
    this.sunMat = new THREE.MeshBasicMaterial({color: '#ffe2b0', map: canvasTexture(256, 256, drawPanes), transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false});
    const pz0 = B.seat.z1 + .1, pz1 = pz0 + 5.2, sun = new THREE.PlaneGeometry(W.w * 1.1, pz1 - pz0).rotateX(-Math.PI / 2);
    // (Skewed a little east, as the sun is in the afternoon.)
    const pp = sun.attributes.position; for (let i = 0; i < pp.count; i++) pp.setX(i, pp.getX(i) + (pp.getZ(i) + (pz1 - pz0) / 2) * .35);
    this.sun = new THREE.Mesh(sun, this.sunMat); this.sun.position.set(W.x + .9, U + .035, (pz0 + pz1) / 2); this.sun.renderOrder = 2; g.add(this.sun);
    this.shaftMat = new THREE.MeshBasicMaterial({color: '#fff0d0', map: canvasTexture(64, 256, drawShaft), transparent: true, opacity: .09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide});
    const rays = [];
    for (const [x, w] of [[-1.6, 1.4], [.2, 1.8], [1.9, 1.2]]) {
      // (Tilted down from the window into the room.)
      const len = 7.4, r = new THREE.PlaneGeometry(w, len).rotateX(-.95);
      rays.push(r.translate(W.x + x + .9, W.sill + W.h * .55 - len / 2 * Math.cos(.95), B.north + len / 2 * Math.sin(.95)).toNonIndexed());
    }
    this.shafts = new THREE.Mesh(mergeGeometries(rays), this.shaftMat); this.shafts.position.y = U; this.shafts.renderOrder = 3; g.add(this.shafts);
    // The lamps' glow on the east wall (it hides with the wall).
    this.glowMat = new THREE.MeshBasicMaterial({color: '#ffcf8a', map: blob, transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false});
    const wl = this.east[0], glows = B.tables.map(([z0, z1]) => new THREE.PlaneGeometry(2.6, 2.6).translate((z0 + z1) / 2 - wl.position.z, U + B.tableTop + 1.2 - wl.position.y, .09).toNonIndexed());
    const glow = new THREE.Mesh(mergeGeometries(glows), this.glowMat); glow.renderOrder = 2; wl.add(glow);
    this.glow = glow;
    // (Light, not things: the furniture check passes through them.)
    for (const m of [shade, this.sun, this.shafts, glow]) m.userData.decal = true;
  }

  // Her two places: the big bed and the window seat (perches: the app
  // jumps her up from the floor beside them), and what she looks at from
  // the seat; where she goes in here, the light under the window.
  layout() {
    const U = this.up, at = (x, z) => V(x, 0, z), Bd = B.bed, S = B.seat, mz = (Bd.z0 + Bd.z1) / 2;
    const box = (x0, x1, z0, z1, y0, y1) => ({kind: 'box', x0, x1, z0, z1, y0, y1});
    return {
      perches: {
        // (Up onto the bed from its south side: the bench stands at its foot.)
        bigBed: {spot: at(Bd.x0 + 1.4, Bd.z1 - 1.45), top: U + Bd.top, base: at(Bd.x0 + 1.4, Bd.z1 + .85), face: -Math.PI / 2},
        windowSeat: {spot: at(.5, S.z1 - .45), top: U + S.top, base: at(.5, S.z1 + .9), face: Math.PI},
      },
      seatLook: V(.5, U + 4, B.north - 8),
      home: V(-1.2, U, -6.4),
      sunSpot: V(B.window.x, U, S.z1 + 1.15),
      tailSolids: [
        box(B.west - .5, B.west + .05, B.north, B.south, U, U + B.wallH),
        box(B.east - .05, B.east + .5, B.north, B.bathDoor.z - B.bathDoor.w / 2, U, U + B.wallH), box(B.east - .05, B.east + .5, B.bathDoor.z + B.bathDoor.w / 2, B.south, U, U + B.wallH),
        box(B.west, B.east, B.north - .5, B.north + .05, U, U + B.wallH), box(B.west, d0, B.south - .05, B.south + .5, U, U + B.wallH), box(d1, B.east, B.south - .05, B.south + .5, U, U + B.wallH),
        box(Bd.x0 - .14, B.east, Bd.z0 - .35, Bd.z1 + .35, U, U + Bd.top), // (the frame stands .12 out, the throw's hem .3) ...B.tables.map(([z0, z1]) => box(B.tableX, B.east, z0, z1, U, U + B.tableTop + 1.1)),
        box(B.wardrobe.x0, B.east, B.wardrobe.z0, B.south, U, U + B.wardrobe.top), box(B.dresser.x0, B.dresser.x1, B.dresser.z0, B.south, U, U + B.dresser.top),
        box(B.chair.x0, B.chair.x1, B.chair.z0, B.chair.z1, U, U + 1.65), box(B.chair.x0, B.chair.x0 + .9, B.chair.z0, B.chair.z1, U, U + B.chair.top), box(B.bench.x0, B.bed.x0, B.bench.z0, B.bench.z1, U, U + B.bench.top),
        {kind: 'cyl', x: B.side.x, z: B.side.z, r: B.side.r + .05, y0: U, y1: U + B.side.top}, box(S.x0, S.x1, B.north, S.z1, U, U + S.top),
        box(d1 - .2, d1 + .05, -2.6, B.south, U, U + D.h),
        {kind: 'cyl', x: B.plant.x, z: B.plant.z, r: .55, y0: U, y1: U + .9},
      ],
      limits: {dist: [1.1, 34], pitch: [.04, 1.25], x: [B.west + .6, B.east - .6], z: [B.north + .4, B.south - .4], y: [U + .08, U + 6.5]},
      // (The camera may stand back past the west wall, which hides: over
      // the living room's roof.)
      camBox: {x: [B.west - 24, B.east - .2], y: [U + .4, U + 14], z: [B.north + .2, B.south - .2]},
      camSolids: [[B.plant.x, B.plant.z, .7, U + 4.2]],
      camBlocks: [],
    };
  }

  // The Room view: from beyond the west wall, looking east at the bed; the
  // window seat on the left, the doors on the right.
  frame(wide) {
    const U = this.up, Bd = B.bed, S = B.seat;
    return {
      // (On a phone, from the corner by the landing: the bed and the seat both.)
      yaw: -Math.PI / 2 + (wide ? .22 : .5),
      from: [-1, U + 1.5, -8.5],
      across: wide
        ? [[S.x0, U + 1, S.z1], [S.x1, U + 1.2, B.north + .3], [B.east - .2, U + 4.4, Bd.z0 - .9], [B.east - .2, U + 4.4, B.bathDoor.z + 1], [d1, U + 4, B.south - .2], [B.wardrobe.x0, U + 2, B.wardrobe.z0]]
        : [[S.x0 + .4, U + .8, S.z1], [B.east - .2, U + 4, Bd.z0], [B.east - .2, U + 4, Bd.z1 + .8], [Bd.x0, U + 1.8, Bd.z1]],
      bottom: [[Bd.x0 - .8, U, (Bd.z0 + Bd.z1) / 2], [S.x0 + 1.5, U, S.z1 + 1]],
      top: [[B.east - .2, U + 4.6, (Bd.z0 + Bd.z1) / 2]],
    };
  }

  // Walking, in here: her floor round what stands on it, and the lane
  // through the doorway (to the landing's side of the wall).
  inLane(v) { return v.z > FLOOR.z1 - .05 && Math.abs(v.x - D.x) < .9; }
  clampFloor(v) {
    if (v.z > FLOOR.z1 && this.inLane(v)) { v.x = Math.min(LANE.x1, Math.max(LANE.x0, v.x)); v.z = Math.min(LANE.z1, v.z); return v; }
    v.x = Math.min(FLOOR.x1, Math.max(FLOOR.x0, v.x)); v.z = Math.min(FLOOR.z1, Math.max(FLOOR.z0, v.z));
    return this.pushOut(v);
  }
  // Out of a kept-clear patch, by its nearest side that's on her floor.
  pushOut(v) {
    for (let k = 0; k < 2; k++) for (const r of KEEP) {
      if (!inside(v, r)) continue;
      const opts = [[r.x0 - v.x, 0], [r.x1 - v.x, 0], [0, r.z0 - v.z], [0, r.z1 - v.z]]
        .filter(([dx, dz]) => { const x = v.x + dx, z = v.z + dz; return x >= FLOOR.x0 - .01 && x <= FLOOR.x1 + .01 && z >= FLOOR.z0 - .01 && z <= FLOOR.z1 + .01; });
      if (!opts.length) continue;
      // (Where two patches overlap, a side that isn't in the other one.)
      const free = opts.filter(([dx, dz]) => { const q = V(v.x + dx + Math.sign(dx) * .02, 0, v.z + dz + Math.sign(dz) * .02); return !KEEP.some(o => inside(q, o)); });
      const [dx, dz] = (free.length ? free : opts).reduce((a, b) => Math.hypot(...a) < Math.hypot(...b) ? a : b);
      v.x += dx + Math.sign(dx) * .02; v.z += dz + Math.sign(dz) * .02;
    }
    return v;
  }
  randomFloorPoint(pad = 0) {
    for (let i = 0; i < 20; i++) {
      const p = V(rand(FLOOR.x0 + pad, FLOOR.x1 - pad), 0, rand(FLOOR.z0 + pad, FLOOR.z1 - pad));
      if (!KEEP.some(r => inside(p, r))) return p;
    }
    return V(-1.2, 0, -6.4);
  }
  // The corners to go by from a to b, round what stands between (the
  // shortest way past the corners; [] when the straight walk is clear).
  path(a, b) {
    if (!blocked(a, b)) return [];
    const nodes = [a, ...CORNERS, b], n = nodes.length, dist = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), done = new Array(n).fill(false);
    dist[0] = 0;
    for (;;) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || u === n - 1) break;
      done[u] = true;
      for (let i = 0; i < n; i++) {
        if (done[i]) continue;
        const d = dist[u] + nodes[u].distanceTo(nodes[i]);
        if (d < dist[i] && !blocked(nodes[u], nodes[i])) { dist[i] = d; prev[i] = u; }
      }
    }
    if (prev[n - 1] < 0) return [];
    const out = [];
    for (let i = prev[n - 1]; i > 0; i = prev[i]) out.unshift(nodes[i].clone());
    return out;
  }
  blocked(a, b) { return blocked(a, b); }
  // (For the tests: the patches she keeps out of, her floor.)
  get keep() { return KEEP; }
  get floorBox() { return FLOOR; }
  // Just inside the doorway, on this side.
  get doorSpot() { return V(D.x, 0, FLOOR.z1 - .3); }

  // The baked room: fetched the first time she's upstairs; until it
  // arrives (or if it can't), the code-built room stays.
  loadBaked() {
    if (this.bakeAsked || !bakedWanted()) return;
    this.bakeAsked = true;
    // (Everything fetched first, pictures too, then swapped in at once: no
    // black room while a picture is still on its way.)
    const pics = {}, tex = name => pics[name] ??= loader.loadAsync(`assets/textures/${name}.webp`).then(t => {
      t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
      return t;
    });
    const glb = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('assets/models/bedroom.glb');
    const want = ['bedroom-light-day', 'bedroom-light-night', ...new Set(Object.values(LOOK).map(l => l[0]).filter(Boolean))];
    // (`bakedReady`: true once it's in, false if it failed; for the tests.)
    this.bakedReady = Promise.all([glb, ...want.map(tex)]).then(async ([gltf]) => {
      const got = {}; for (const n of want) got[n] = await pics[n];
      this.useBaked(gltf, n => got[n]);
      return true;
    }).catch(e => { console.warn('baked bedroom', e); return false; });
  }

  useBaked(gltf, tex) {
    const H = this.hall, M = H.materials, N = this.materials, g = this.group, root = gltf.scene;
    const [sd, sn] = root.userData.lightScale || [1, 1];
    const day = tex('bedroom-light-day'), night = tex('bedroom-light-night');
    for (const t of [day, night]) { t.channel = 1; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 1; }
    const bake = this.bake = {night: {value: 0}, nightMap: {value: night}, scale: {value: new THREE.Vector2(sd, sn)}, exposure: {value: BAKE_EXPOSURE.day}};
    // A plain material, its colour times the baked light (mixed day to night).
    const baked = (map, color) => {
      const m = new THREE.MeshBasicMaterial({map, color: color || '#ffffff', lightMap: day});
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, {bakeNight: bake.night, nightMap: bake.nightMap, bakeScale: bake.scale, bakeExposure: bake.exposure});
        sh.fragmentShader = 'uniform sampler2D nightMap;\nuniform vec2 bakeScale;\nuniform float bakeNight, bakeExposure;\n' + sh.fragmentShader.replace(
          /vec4 lightMapTexel = texture2D\( lightMap, vLightMapUv \);\s*reflectedLight\.indirectDiffuse \+= [^;]*;/,
          'reflectedLight.indirectDiffuse += mix(texture2D(lightMap, vLightMapUv).rgb * bakeScale.x, texture2D(nightMap, vLightMapUv).rgb * bakeScale.y, bakeNight) * bakeExposure;');
      };
      m.customProgramCacheKey = () => 'bedroom-baked';
      return m;
    };
    const mats = {};
    const made = (mesh) => {
      const name = mesh.material.name, lit = !mesh.geometry.attributes.uv1 || name === 'shade';
      if (lit) return {leaf: M.leaf, walnut: N.walnut, mirror: M.mirror, shade: M.shade}[name] ?? new THREE.MeshStandardMaterial({color: mesh.material.color, roughness: .6});
      if (name === 'chair') return mats.chair ??= baked(mesh.material.map, null);
      const [pic, tint] = LOOK[name] || [null, '#cccccc'];
      return mats[name] ??= baked(pic && tex(pic), tint);
    };
    // Out with the code-built room, but its wall panels (invisible now: each
    // carries its baked wall, so the hiding works as before) and the window's view.
    const panels = [...this.south, ...this.north, this.west, ...this.east];
    for (const o of [...g.children]) if (!panels.includes(o) && o !== this.window && o !== this.shafts) g.remove(o);
    for (const p of panels) for (const c of [...p.children]) p.remove(c);
    for (const c of [...this.window.children]) if (c.material !== N.view) this.window.remove(c);
    // (The baked bars stand in the wall's thickness: the view goes behind them, at the wall's outer face.)
    for (const c of this.window.children) c.position.z = -.28;
    N.wall.visible = false;
    root.position.y = this.up; g.add(root); g.updateMatrixWorld(true);
    const byName = {'wall-west': this.west};
    this.south.forEach((p, i) => byName['wall-south-' + i] = p); this.north.forEach((p, i) => byName['wall-north-' + i] = p); this.east.forEach((p, i) => byName['wall-east-' + i] = p);
    const hangs = {north: this.north[1], east: this.east[0], south: this.south[1]};
    const meshes = []; root.traverse(o => { if (o.isMesh) meshes.push(o); });
    for (const m of meshes) {
      m.material = made(m); m.castShadow = false; m.receiveShadow = !!m.material.isMeshStandardMaterial;
      const [kind] = m.name.split('_'), on = byName[m.name] || hangs[kind];
      if (on) on.attach(m);
      // (Knobs, twigs, books: left out of the House view from afar.)
      if (kind === 'small') m.userData.houseR = 0;
    }
    this.baked = root;
    this.sun.visible = false;
  }

  update(camera, dt = 0, night = false) {
    if (!this.bakeAsked) this.loadBaked();
    if (this.bake) {
      // (Day to night over about a second, as the rest of the house.)
      const k = 1 - Math.exp(-3 * dt), b = this.bake;
      b.night.value += ((night ? 1 : 0) - b.night.value) * k;
      b.exposure.value = BAKE_EXPOSURE.day + (BAKE_EXPOSURE.night - BAKE_EXPOSURE.day) * b.night.value;
      this.shaftMat.opacity += ((night ? 0 : .09) - this.shaftMat.opacity) * k;
      this.shafts.visible = this.shaftMat.opacity > .005 && this.north[1].visible;
      const view = this.materials.view;
      view.emissiveIntensity += ((night ? .03 : .9) - view.emissiveIntensity) * k;
      view.color.lerp(night ? NIGHT_VIEW : DAY_VIEW, k);
      this.window.visible = this.north[1].visible;
      return;
    }
    // Day: the sunbeam on the floor; night: the lamps' glow on the wall, the
    // view gone dark.
    const k = 1 - Math.exp(-3 * dt), to = (a, b) => a + (b - a) * k;
    this.sunMat.opacity = to(this.sunMat.opacity, night ? 0 : .5);
    this.shaftMat.opacity = to(this.shaftMat.opacity, night ? 0 : .09);
    this.glowMat.opacity = to(this.glowMat.opacity, night ? .75 : .12);
    const view = this.materials.view;
    view.emissiveIntensity = to(view.emissiveIntensity, night ? .03 : .9);
    view.color.lerp(night ? NIGHT_VIEW : DAY_VIEW, k);
    this.sun.visible = this.sunMat.opacity > .01; this.shafts.visible = this.shaftMat.opacity > .005 && this.north[1].visible;
    // (The doors and the mirror go with their walls.)
    this.bathDoor.visible = this.east[1].visible;
    this.window.visible = this.north[1].visible;
  }
}

// Travertine: warm cream, soft bands, small pores.
function drawStone(g, w, h) {
  g.fillStyle = '#e6dac4'; g.fillRect(0, 0, w, h);
  let x = 5; const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(${r() < .5 ? '255,250,240' : '150,125,90'},${r() * .12})`; g.fillRect(0, y, w, 3); }
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(120,98,70,${.15 + r() * .25})`; g.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 1.5); }
}

// The painting: a pale sea under a hazy sky, brushed plaster all over.
function drawArt(g, w, h) {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#e9dcc6'); sky.addColorStop(.5, '#e3d6bf'); sky.addColorStop(.62, '#b9c3c0'); sky.addColorStop(.78, '#9fb0b4'); sky.addColorStop(1, '#d8c9ad');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  let x = 9; const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
  // (A far headland, a glow where the sun was.)
  g.fillStyle = 'rgba(128,140,138,.55)'; g.beginPath(); g.moveTo(w * .55, h * .62); g.quadraticCurveTo(w * .8, h * .5, w, h * .56); g.lineTo(w, h * .64); g.closePath(); g.fill();
  const glow = g.createRadialGradient(w * .3, h * .5, 0, w * .3, h * .5, w * .3); glow.addColorStop(0, 'rgba(255,240,205,.6)'); glow.addColorStop(1, 'rgba(255,240,205,0)');
  g.fillStyle = glow; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,248,232' : '140,120,90'},${r() * .12})`; g.fillRect(r() * w, r() * h, 6 + r() * 30, 2 + r() * 5); }
}

// A soft dark patch, full in the middle, fading to nothing at the edges.
function drawBlob(g, w, h) {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ex = Math.min(x, w - 1 - x) / (w / 2), ey = Math.min(y, h - 1 - y) / (h / 2), v = Math.min(1, ex / .7) * Math.min(1, ey / .7);
    const a = v * v * (3 - 2 * v) * 255, i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = a; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}
// The window's panes as the sun throws them: soft bright squares, the bars' shadows between.
function drawPanes(g, w, h) {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.filter = 'blur(5px)';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const a = .55 + .45 * (1 - j * .5); g.fillStyle = `rgba(255,255,255,${a})`;
    g.fillRect(w * (.03 + i * .245), h * (.06 + j * .47), w * .2, h * .4);
  }
  g.filter = 'none';
  const fade = g.createLinearGradient(0, 0, 0, h); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(.7, 'rgba(0,0,0,.2)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = fade; g.fillRect(0, 0, w, h);
}
// A ray: brightest in the middle, fading at the sides and both ends.
function drawShaft(g, w, h) {
  const across = g.createLinearGradient(0, 0, w, 0); across.addColorStop(0, '#000'); across.addColorStop(.5, '#fff'); across.addColorStop(1, '#000');
  g.fillStyle = across; g.fillRect(0, 0, w, h);
  const along = g.createLinearGradient(0, 0, 0, h); along.addColorStop(0, 'rgba(0,0,0,1)'); along.addColorStop(.25, 'rgba(0,0,0,0)'); along.addColorStop(.75, 'rgba(0,0,0,0)'); along.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = along; g.fillRect(0, 0, w, h);
}
// Out of the window: a hazy sky, the sea, a green headland, an olive tree
// leaning in on the left, the terrace's grasses and pots at the bottom.
function drawView(g, w, h) {
  let x = 3; const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
  const sky = g.createLinearGradient(0, 0, 0, h * .55); sky.addColorStop(0, '#bcd3de'); sky.addColorStop(1, '#eef0e6');
  g.fillStyle = sky; g.fillRect(0, 0, w, h * .56);
  const sea = g.createLinearGradient(0, h * .52, 0, h * .7); sea.addColorStop(0, '#8fb2bf'); sea.addColorStop(1, '#6f97a6');
  g.fillStyle = sea; g.fillRect(0, h * .52, w, h * .2);
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(r() * w, h * (.54 + r() * .15), 8 + r() * 30, 1); }
  // (The headland, hazy with distance.)
  g.fillStyle = '#7f9a7a'; g.beginPath(); g.moveTo(w * .45, h * .53); g.quadraticCurveTo(w * .72, h * .38, w, h * .42); g.lineTo(w, h * .55); g.lineTo(w * .45, h * .55); g.fill();
  g.fillStyle = 'rgba(238,240,230,.35)'; g.fillRect(w * .45, h * .38, w * .55, h * .17);
  // (The terrace: warm stone, grasses, two pots.)
  g.fillStyle = '#d9c7a8'; g.fillRect(0, h * .72, w, h * .28);
  for (let i = 0; i < 260; i++) { const gx = r() * w, gy = h * (.62 + r() * .2); g.strokeStyle = `rgba(${120 + r() * 60},${130 + r() * 40},${80 + r() * 30},.7)`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(gx, h * .8); g.quadraticCurveTo(gx + (r() - .5) * 20, gy + 10, gx + (r() - .5) * 30, gy); g.stroke(); }
  for (const [px, s] of [[.62, 1], [.8, .8]]) { g.fillStyle = '#b89a76'; g.beginPath(); g.moveTo(w * (px - .06 * s), h * .78); g.lineTo(w * (px + .06 * s), h * .78); g.lineTo(w * (px + .045 * s), h * .92); g.lineTo(w * (px - .045 * s), h * .92); g.fill(); }
  // (The olive: a twisting trunk from the left, a soft grey-green crown.)
  g.strokeStyle = '#5a4a3a'; g.lineWidth = 14; g.beginPath(); g.moveTo(w * .08, h); g.bezierCurveTo(w * .14, h * .7, w * .05, h * .45, w * .2, h * .25); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(w * .12, h * .55); g.quadraticCurveTo(w * .3, h * .4, w * .38, h * .2); g.stroke();
  for (let i = 0; i < 1600; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); const cx = i % 2 ? .22 : .34, cy = i % 2 ? .18 : .14;
    g.fillStyle = `rgba(${95 + r() * 40},${115 + r() * 35},${75 + r() * 25},.8)`; g.beginPath(); g.ellipse(w * (cx + Math.cos(a) * d * .2), h * (cy + Math.sin(a) * d * .14), 7, 3, r() * 3, 0, Math.PI * 2); g.fill(); }
}
