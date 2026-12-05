# Handoff (2026-12-05): baked bathroom, session 2 next

## Goal and exact next step
The bathroom built in Blender like the bedroom (`docs/bathroom-baked-plan.md`,
Merlin approved). Session 1 is done: stills next to the reference in
`docs/house/bathroom-blender-stills.jpg` (top: the picture; middle: Blender
day and night; bottom: what the phone will show). **Next: Merlin (and
Lettuce) look at those stills.** Once they're happy, session 2: put it in
the app (checks in the plan's "Done when").

## Done (session 1)
- `8b8d755`: the app's baked-room loader moved into `dist/baked-room.js`;
  the bedroom's stills are pixel-identical before and after, `bedroom.mjs` 11/11.
- `bf8b55b`: the Blender helpers moved into `tools/blender/baked.py`; the
  bedroom builds identically.
- `2aca31d`: `dist/bathroom-plan.js` (plan `A` on its own, plus `A.glass`),
  `tools/blender/bathroom.py`, stone texture (Poly Haven marble_01, CC0).
- A reviewer subagent checked the diff: nothing broken.

## Left for session 2
1. Bake again first (the EXRs don't survive the session, about 40 min):
   `node tools/blender/plan-json.mjs bathroom > models/bathroom/plan.json && python3 tools/blender/bathroom.py stills bake`.
2. `tools/blender/export.py` is still the bedroom's alone: give it a room
   argument (bathroom's DROP: ceiling, door-dark, downlight, view, leaf, roll;
   wall names `wall-west-0..2`, `wall-north-0/2/3`, `wall-east`, `wall-south`).
3. `bathroom.js`: use `A.glass` for its walls instead of `window` (no
   `north[1]` any more); `useBaked` from `baked-room.js`; the house's outside
   (`dist/house-shell.js`) glazed the same; tail and tub edge against the glass
   (`clipping.mjs`); `bathroom.mjs` 21/21; upstairs draw calls at most 137.
4. The window/glass "portal" light in both rooms' Blender scripts points
   outward (reviewer's catch: rotation `(pi/2, 0, 0)` aims it north), so it
   adds little. Fixing it brightens the bake; decide with the stills.
5. The walnut still reads darker than the picture's; the picture's painting,
   chair and chest are left out (plan: "Not in this version").
- Older: bedroom window-seat overlap (-13 cm), brass has no shine, the
  review-pack step of the Deploy workflow fails; Merlin's phone check of the
  live bedroom. Setup line for Merlin: `pip install bpy && npm i -g @gltf-transform/cli`.

## Files to look at first
`docs/bathroom-baked-plan.md`, `tools/blender/bathroom.py`, `tools/blender/export.py`,
`dist/baked-room.js`, `dist/bedroom.js` (`useBaked` as the example), `dist/bathroom.js`.
