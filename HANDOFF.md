# Handoff (2026-12-06): baked bathroom live (build 594)

## Goal and exact next step
The bathroom built in Blender with baked light (`docs/bathroom-baked-plan.md`)
is on the preview: build 587, commit `dfb4fc7`,
https://jvtomax99.github.io/Cat-app/preview/. **Live** since 2026-12-05 (`MILESTONES.md`). Next: Merlin's phone check of
the live bathroom; then the small items under "Left".

## Done
- Session 1: shared loader `dist/baked-room.js`, shared Blender helpers
  `tools/blender/baked.py` (bedroom unchanged: same stills, `bedroom.mjs`
  11/11), `tools/blender/bathroom.py`, stone texture (CC0).
- Session 2: `export.py bathroom`; `bathroom.js` glass wall (3 north panels
  round `A.glass`, a painted view), baked room swapped in upstairs; the house's
  outside glazed the same; `tools/qa/bathroom-baked.mjs`.
- Checks: `bathroom.mjs` 21/21; House view all pass, upstairs 111 draw calls
  (was 137); download +0.69 MB; reviewer subagent: no bugs.
- `clipping.mjs` bathroom: tail PASS; body FAIL as this morning (ear into the
  wall behind the vanity -7 cm, tap -5 cm: both there before), plus small new
  ones: knee into the counter top -3 cm while drinking, elbow into the mat
  -2 cm, a paw into the bowl's edge -7 cm (once, loafing on the counter).

## Left
- Done: rebaked with the mat .04 tall; the app's squash is gone. Clipping
  bathroom now body PASS, tail PASS.
- Done: outside the glass now shows 4 upright bars like the inside (`panes: 5`).
- Both rooms' window "portal" light in Blender points outward (adds little).
- `A.window` in `bathroom-plan.js` is unused now.
- Done: bathroom brass shines (`shiny` in `baked-room.js`: metal plus its bake).
- Older: bedroom window-seat overlap, the Deploy workflow's
  review-pack step hangs or fails (the site step passes).
- Setup line for Merlin: `pip install bpy && npm i -g @gltf-transform/cli`.

## Files to look at first
`dist/bathroom.js` (`useBaked`), `dist/baked-room.js`, `tools/blender/bathroom.py`, `tools/blender/export.py`.
