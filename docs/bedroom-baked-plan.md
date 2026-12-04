# Plan: the bedroom built in Blender, with baked light

## Context
Merlin wants the bedroom to look like his reference picture
(`docs/house/reference-bedroom.jpg`). Restyling it in code (furniture,
photo textures, soft shadows, sunbeam, lamp glow, sea view) got it closer,
but "it needs a lot more work". The gap is light (even and too bright, where
the picture has soft falloff and dim corners) and shapes (boxes, where the
picture has soft, curved, detailed furniture). Code-built boxes can't close
that gap. Merlin picked the route the polished three.js rooms online use:
model the room in Blender, work out realistic light once ("bake" it into
textures), and have the phone simply show it. It's fast on phones and looks
near-photo.

How others do it: the "my room in 3D" portfolio sites (three.js) and the
three.js Journey course's baked room all do this: Blender, Cycles bake to a
lightmap, GLB, one simple material. Where Mochi can do better: two bakes
(day and night) that fade into each other as her day turns, and a living cat
moving through it, which those static rooms don't have.

## In plain words (for Merlin)
0. **Save first.** The code restyle (this session's work) is still
   uncommitted because the commit keeps being refused. Merlin types "commit
   and push to the preview branch" (or adds a permission rule). Nothing new
   starts until that's on the preview.
1. **Session 1: build it in Blender, outside the app.** A script builds the
   bedroom in Blender from the same floor plan Mochi already walks on:
   soft, rounded bed and headboard, a draped duvet with folds, the bench,
   armoire, leather chair, lamps and the painting, with the same photo
   textures. Free ready-made models (Poly Haven, CC0) where they fit:
   nightstands, vases, frames. For the two hero pieces, the bed and the
   leather chair, I show the best free option and 2 or 3 paid ones side by
   side (price, link, license; the budget is $50). Blender works out the
   light twice, once for an afternoon sun through the window and once for
   lamps at night. **Proof:** a still picture of each bake next to the
   reference picture. The app doesn't change in this session.
2. **Session 2: put it in the app.** The bedroom's furniture and walls come
   from the Blender file instead of code. Where she walks, jumps and naps
   stays exactly the same, so all her bedroom tricks keep working. Day and
   night fade into each other. The walls still hide when the camera swings
   behind them. **Proof:** the bedroom tests, the furniture-clipping check,
   and the House view test pass, plus pictures.
3. **Session 3: polish and check.** A separate reviewer checks the work,
   then it goes to the preview, and Merlin checks it on his phone (looks,
   speed, download time).

**Done when:** on Merlin's phone the bedroom's Room view, by day and by
night, has the reference picture's soft light and rounded furniture; she
still does everything she does there (`tools/qa/bedroom.mjs` 11 of 11,
`clipping.mjs` bedroom clean); it draws no more than today (upstairs about
152 draw calls); it adds at most 3 MB to the download; and it's as smooth
as today on his phone.

**Not in this version:** the other rooms (the bedroom will look richer than
the rest until they're done one by one, a later decision); moving the
furniture (a move means re-baking); Mochi casting sharp shadows on the baked
room (she gets the soft shadow under her she has now); the duvet lump.

**Biggest risk:** this becomes the way rooms are built. If the bedroom works,
the other six will look cheap beside it until they're redone too, which is
several sessions each. Worth showing the session-1 stills to Lettuce before
session 2.

## Meshy and Runway (Merlin, 2026-12-04: "use them if needed")
Balance on 2026-12-04: Meshy 122 credits, Runway 393 credits.
- **Runway images** (cheap, biggest win per credit): the painting over the
  bed and the view out of the window, as real pictures in the reference's
  style instead of code-drawn ones.
- **Meshy or Runway 3D**, only for soft, organic pieces that are hard to
  model by script: the leather sling chair, the draped duvet and pillows,
  the alabaster and brass lamps, the vase of olive twigs.
- **Not** for crisp pieces (armoire, bench, bed frame, walls, window): AI
  models come out with wobbly straight edges, too many triangles, and
  shading painted into their colours, which fights the baked light. Blender
  script for those.
- Every AI model: shrunk (Meshy remesh or Blender decimate) to a phone
  budget, its painted shading flattened, then baked with the room.
  CREDITS.md row each (plan terms allow a public site: CREDITS.md).

## Assumptions (to confirm or correct)
- Furniture stays where it is now (`B` in `dist/bedroom.js`), so her walking
  and perches don't change.
- Blender runs in the cloud session through its Python package (`pip
  install bpy`, free, about 400 MB). Cloud installs vanish, so I'll give
  Merlin one line for the environment's setup script.
- Free models first, and nothing is bought without his yes (assets.md).
- Her window seat stays, though it isn't in the picture.

## Technical approach (for the building sessions)
- **One floor plan for both.** Move `B` (and `D`, `KEEP` inputs) out of
  `dist/bedroom.js` into a three-free data module `dist/bedroom-plan.js`.
  `bedroom.js` imports it; `tools/blender/plan-json.mjs` writes it as JSON
  for Blender. Layout, perches, `KEEP`, `path`, `clampFloor` untouched.
- **Blender build script** `tools/blender/bedroom.py` (run with the `bpy`
  package): builds walls (separate named objects per panel, matching the
  `south`/`north`/`west`/`east` panels in `bedroom.js`), floor, furniture
  (bevel + subdivision modifiers; cloth-draped duvet and throw), imports
  Poly Haven GLBs (fetched by a small download script into `models/`, not
  served), applies `dist/assets/textures/*.webp`. Second UV set via Smart UV
  Project, Cycles CPU bake (denoised) of light only, twice: day (sun +
  sky through the window) and night (the two lamps + faint moon). Saves the
  lightmaps as `dist/assets/textures/bedroom-light-day.webp` /
  `-night.webp` (2048), exports `dist/assets/models/bedroom.glb` (merged by
  material, meshopt via `gltfpack` like Mochi's model:
  `dist/real-cat.js:317` shows the loader with `MeshoptDecoder`). Also
  renders stills for review.
- **In the app** (`dist/bedroom.js`): load the GLB with `GLTFLoader` +
  `MeshoptDecoder` (as `real-cat.js`), keep the current code-built room until
  it arrives (and as the fallback if it fails). Materials: map × lightmap,
  with the two lightmaps mixed by one uniform (`onBeforeCompile` on
  `MeshStandardMaterial`, or a small `ShaderMaterial`), driven from
  `update(camera, dt, night)` (already wired from `dist/hall.js`). Wall
  meshes found by name and pushed into `H.walls` / `this.walls` so hiding
  keeps working. Window view, painting, mirror as now. Drop `buildLight`'s
  fake shadows and sunbeam once the bake has the real ones, but keep the
  light rays if they still help. Mark the GLB's meshes for the House view's
  small-thing culling as `app.js` already does by size (`HOUSE_SMALL`,
  `insideOnly`).
- `node tools/offline-list.mjs` after adding the files; `CREDITS.md` rows for
  every model; `docs/ARCHITECTURE.md` row for `bedroom.js` and a new one for
  `tools/blender/`; `SPEC.md` gets the "Done when" above.

## Verification
- Session 1: stills from Blender (day, night, same angle as the reference)
  next to `docs/house/reference-bedroom.jpg`; Merlin looks before session 2.
- Session 2: `npm run check`; `node tools/qa/bedroom.mjs` (seeds 4 and 5);
  `ROOM=bedroom SEC=90 node tools/qa/clipping.mjs`;
  `node tools/qa/house-view.mjs` (upstairs draw calls); stills with
  `tools/qa/bedroom-look.mjs` (day and `NIGHT=1`); GLB + lightmaps size.
- Session 3: reviewer subagent on the diff; push; run "Deploy site"; check
  `/preview/version.json`; Merlin's phone check of looks and smoothness.

## Session handling
This session is already heavy (many pictures read). After Merlin approves
this plan and the save works, I write `HANDOFF.md` and start session 1 fresh
rather than begin the Blender work here.
