# Handoff (2026-12-04): baked bedroom, session 1 done; next, session 2

## Goal and exact next step
Merlin wants the bedroom to look like `docs/house/reference-bedroom.jpg`
(plan: `docs/bedroom-baked-plan.md`). Session 1 done; Lettuce liked the
stills. Merlin picked (2026-12-04): **bed built in Blender, chair from
Meshy** (done: `7a0eebb`). **Next: session 2, put the baked room in the
app** (plan's "In the app" section), then preview, his phone check, "Go live".

## Done (session 1)
- `3757b1a` floor plan `B` moved to `dist/bedroom-plan.js` (bedroom.js
  re-exports it; bathroom.js unchanged). `bedroom.mjs` 11 of 11, `npm run
  check` passes. `tools/blender/plan-json.mjs` writes it as JSON.
- `40d13fa` `tools/blender/bedroom.py`: builds the room, cloth-draped duvet
  and throw, Runway painting and window view (`models/bedroom/src/`, 12
  credits, CREDITS.md), bakes day and night into one shared 2048 lightmap
  each (denoised), renders stills. How it works and gotchas: ARCHITECTURE.md
  "Blender bedroom". Full run about 40 minutes on this 4-core box.
- SPEC.md: the baked bedroom's Done when.
- Proof: `qa-out/bedroom-blender/compare.jpg` (reference, day, night) and
  `phone-compare.jpg` (full render vs colour-times-lightmap, what the phone
  will show: they match). qa-out is not committed; rerun to get them.

## Left
- Small looks left: no fringe on the throw, bench not arched like the
  picture's, the duvet a bit stiff.
- Session 2 per plan: GLB export (gltfpack, meshopt), lightmaps to webp,
  three.js loader with day/night mix, walls by name into `H.walls`.
- Setup script line for Merlin (cloud installs vanish): `pip install bpy`.

## Bed and chair (decided)
Bed: Blender (`slab` headboard with rounded top, `pillow` shapes, cloth
duvet). Chair: Meshy (`models/bedroom/src/chair.glb`, 7 MB source: shrink
it for the GLB, e.g. decimate to about 8k triangles; 30 credits, 92 left).
Paid models were set aside: this repo is public (assets.md rule 9).

## Files to look at first
`tools/blender/bedroom.py`, `docs/bedroom-baked-plan.md`,
`dist/bedroom-plan.js`, `dist/bedroom.js`, `dist/real-cat.js:317`.
