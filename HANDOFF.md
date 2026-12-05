# Handoff (2026-12-05): baked bathroom, session 1 next

## Goal and exact next step
The bedroom built in Blender is live (build 576). Merlin wants the same for
the bathroom (`docs/house/reference-bathroom.jpg`). Plan approved:
`docs/bathroom-baked-plan.md` (tall glass wall over the tub; her floor plan
unchanged). **Next: its session 1:** share the bedroom's pipeline (Blender
helpers; `dist/baked-room.js` loader out of `bedroom.js`, bedroom must test
and look the same), then `tools/blender/bathroom.py`, bake, stills next to
the reference. Show Merlin (and Lettuce) the stills before session 2.

## Done
- Baked bedroom sessions 1 and 2, live in build 576 (`MILESTONES.md`).
  How it works: ARCHITECTURE.md "Blender bedroom" and the `bedroom.js` row.

## Left
- Bedroom: the old window-seat overlap (-13 cm), brass has no shine, the
  review-pack step of the Deploy workflow fails (the site step passes).
- Merlin's phone check of the live bedroom.
- Setup script line for Merlin: `pip install bpy && npm i -g @gltf-transform/cli`.

## Files to look at first
`docs/bathroom-baked-plan.md`, `dist/bathroom.js` (`A`, `build`),
`tools/blender/bedroom.py`, `tools/blender/export.py`, `dist/bedroom.js`
(`loadBaked`, `useBaked`), `dist/house-shell.js` (outside windows).
