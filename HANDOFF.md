# Handoff (2026-12-04): bedroom restyled on the preview; next, the baked bedroom (session 1 of 3)

## Goal and exact next step
Merlin wants the bedroom to look like `docs/house/reference-bedroom.jpg`.
The code restyle is on the preview (commit 0a60578) but "it needs a lot
more work". He approved the plan in `docs/bedroom-baked-plan.md`: rebuild the
bedroom in Blender with baked light (day and night), load it as a GLB.
**Next: session 1 of that plan.** Install `bpy` (`pip install bpy`), write
`dist/bedroom-plan.js` (the `B` plan moved out of `bedroom.js`) and
`tools/blender/bedroom.py`, build and bake the room, render day and night
stills at the reference's angle, show them next to the reference. The app
does not change in session 1. Show Merlin free vs paid options (assets.md)
for the bed and the leather chair before using any.

## Done
- Earlier this session: bedroom restyle to the picture (cream boucle
  headboard, walnut bench and armoire, leather lounge chair, travertine side
  table, bronze window bars, linen curtains, painting, big cream rug), then
  photo textures (Poly Haven CC0, recoloured: `dist/assets/textures/`),
  soft shadows under furniture and along walls, sunbeam and rays by day,
  lamp glow by night, a painted sea view (`buildLight`, `drawView` in
  `dist/bedroom.js`). Checks: `bedroom.mjs` 11 of 11, `house-view.mjs` all
  pass (upstairs 152 draw calls), clipping clean, `npm run check` passes.
- `.claude/settings.json`: allows git add, commit and push to the preview
  branch (the Auto mode check refused six saves without it, 2026-12-03/04).
- Three reference pictures in `docs/house/` (bedroom, bathroom, outside).

## Left
- Merlin's phone check of the restyle on /preview/ (not done yet).
- Baked bedroom sessions 1 to 3 (`docs/bedroom-baked-plan.md`).
- Bathroom and outside restyles: after the bedroom (SPEC.md).
- "Go live" is still held (see the previous handoff's furniture-clipping list
  in git history: `git show 1451045:HANDOFF.md`).

## Decisions (in SPEC.md / assets.md)
- Meshy (122 credits) and Runway (393 credits) may be used for furniture and
  pictures (Merlin, 2026-12-04; `docs/assets.md` exception). Runway images
  for the painting and window view; AI 3D only for soft pieces (chair,
  duvet, lamps, vase), not crisp ones.
- Start future sessions on the preview branch if the app lets you pick it;
  otherwise the settings rule above covers saving there.

## Files to look at first
`docs/bedroom-baked-plan.md`, `dist/bedroom.js` (`B`, `build`, `buildLight`,
`layout`, `update`), `dist/hall.js` (`update` passes `dt, night`),
`dist/real-cat.js:317` (GLB + meshopt loading), `tools/qa/bedroom.mjs`,
`tools/qa/bedroom-look.mjs`.
