// The bathroom's floor plan (hall frame; heights above its floor), on its
// own with no three.js, so the Blender build (tools/blender/bathroom.py,
// through tools/blender/plan-json.mjs) and the app read the same numbers.
// Where she walks and perches is worked out from it in bathroom.js.
import {B as BED} from './bedroom-plan.js';

export const A = {
  west: 7.45, east: 16.2, south: -.45, north: -9.95, wallH: 9.5,
  // The doorway from the bedroom (in line with its door, over the study's
  // own doorway); its leaf stands open into this room, against the south jamb.
  door: {z: BED.bathDoor.z, w: BED.bathDoor.w, h: BED.bathDoor.h},
  window: {x: 14.1, w: 3.0, sill: 3.4, h: 3.6},
  // The tall glass wall over the tub (Merlin, 2026-12-05; baked plan): from
  // the floor to near the ceiling, slim bronze bars. Only the Blender build
  // reads it so far; the app's walls and the house's outside take it in
  // session 2 (docs/bathroom-baked-plan.md), replacing `window`.
  glass: {x0: 12.0, x1: 16.0, h: 8.2},
  tub: {x0: 12.0, x1: 16.2, z0: -9.95, z1: -8.05, top: 1.45},
  vanity: {x0: 7.75, x1: 11.15, z0: -9.95, z1: -8.55, top: 2.15},
  basin: {x: 10.2, z: -9.2, r: .5, h: .34},
  // The tall tap: from the back of the counter up and over, its spout over
  // the basin's near side (where the water falls).
  tap: {x: 9.88, z0: -9.78, z1: -9.2, h: 1.45},
  toilet: {x0: 14.55, x1: 16.2, z0: -4.2, z1: -2.9, seat: 1.05},
  roll: {x: 15.93, y: .95, z: -1.6, r: .14},
  mat: {x0: 12.9, x1: 15.3, z0: -7.3, z1: -5.9},
  rail: {z0: -7.6, z1: -5.7, y: 3.2},
  plant: {x: 11.58, z: -9.5},
};
