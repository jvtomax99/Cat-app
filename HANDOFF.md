# Handoff (2026-12-04): baked bedroom, session 2 done; next, session 3

## Goal and exact next step
Merlin wants the bedroom to look like `docs/house/reference-bedroom.jpg`
(plan: `docs/bedroom-baked-plan.md`). Session 2 is done and on the preview
(`5a5087a`). **Next: session 3:** a separate reviewer subagent on the diff
since `150157c`, fix what it finds, Merlin's phone check (looks, smoothness,
download time), then "Go live" only on his word.

## Done (session 2)
- `tools/blender/bedroom.py`: Meshy chair decimated to 8k triangles; metal
  baked as matte (brass came out black); duvet and throw tucked in (they
  hung half a metre into her walkway and over the bench); low-poly leaves.
- `tools/blender/export.py`: GLB joined by material (39 meshes, 67k
  triangles), walls by name, lightmaps to webp. Steps: ARCHITECTURE.md
  "Blender bedroom".
- `dist/bedroom.js` `loadBaked`/`useBaked`: loads it the first time she's
  upstairs, day/night lightmap mix, walls hang on the old panels so hiding
  works; code-built room stays until it arrives, if it fails, or with
  `?bakedroom=0`.
- Checks (final bake): `bedroom.mjs` 11 of 11 (seeds 4, 5); House view
  upstairs 137 draw calls (was 152); download +1.19 MB (limit 3);
  `npm run check` passes; clipping bedroom: bed and tail clean, body only
  the window seat (-13 cm; the old room -25 cm there, so not new).
  Stills: `node tools/qa/bedroom-baked.mjs` (beside Blender's phone-*.png),
  `bedroom-look.mjs` (`NIGHT=1`).

## Left
- Window seat: her head goes into the window wall when she loafs (old).
- Small looks: brass is matte (no shine), throw has no fringe, bench not
  arched, the app's painted window view (not the Runway one Blender used).
- Setup script line for Merlin (cloud installs vanish):
  `pip install bpy && npm i -g @gltf-transform/cli`.

## Files to look at first
`dist/bedroom.js` (`LOOK`, `loadBaked`, `useBaked`, `update`),
`tools/blender/export.py`, `tools/qa/bedroom-baked.mjs`.
