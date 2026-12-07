// The bedroom's floor plan (hall frame; heights above the bedroom's floor),
// on its own with no three.js, so the Blender build (tools/blender/
// bedroom.py, through tools/blender/plan-json.mjs) and the app read the same
// numbers. Where she walks and perches is worked out from it in bedroom.js.
export const B = {
  west: -7, east: 7, south: -.45, north: -16.45, wallH: 9.5,
  // The door from the landing (the hall's `bedDoor`), its leaf standing
  // open into the room; the bathroom's door, over the study's doorway.
  door: {x: -4.6, w: 2.2, h: 5.0},
  bathDoor: {z: -5.45, w: 2.2, h: 5.0},
  window: {x: .5, w: 6.0, sill: 1.9, h: 5.6},
  bed: {x0: 2.45, x1: 6.95, z0: -13.15, z1: -8.15, top: 1.72},
  tables: [[-14.15, -13.35], [-7.95, -7.15]], tableX: 6.0, tableTop: 1.65,
  // (1.5 deep, Merlin 2026-12-07: at 1.0 she sat half off its front edge.)
  seat: {x0: -2.95, x1: 3.95, z0: -16.45, z1: -14.95, top: 1.6},
  wardrobe: {x0: 1.85, x1: 6.95, z0: -1.55, z1: -.45, top: 7.6},
  // (On the landing's wall, between the door and the wardrobe: from the
  // Room view, by the west wall, it would stand in front of everything.)
  dresser: {x0: -2.6, x1: .6, z0: -1.35, z1: -.45, top: 2.9},
  bench: {x0: 1.15, x1: 2.2, z0: -12.5, z1: -8.8, top: 1.22},
  // (The lounge chair faces the bed; the side table by its arm.)
  chair: {x0: -6.7, x1: -4.3, z0: -14.0, z1: -11.6, top: 2.8},
  side: {x: -5.2, z: -10.5, r: .5, top: 1.15},
  rug: {x0: -5.0, x1: 5.6, z0: -14.6, z1: -6.7},
  plant: {x: -6.2, z: -15.6},
};
