# Handoff (2026-12-07): slow preview deploy fixed; small leftovers remain

## Goal and exact next step
Live is build 597 (`c47a967`, `MILESTONES.md`). Preview is build 599 (only
deploy changes). Next: Merlin picks one of the items under "Left".

## Done
- `3983de5`: `preview.yml` dispatches "Deploy site" on the preview branch, so
  Pages labels each publish with that branch's newest commit. Merlin added the
  preview branch to Settings, Environments, github-pages, "Deployment branches
  and tags" (main plus the preview branch). Checked: /preview/ showed 3983de5
  about 4 minutes after the run started; live stayed 597.
- CLAUDE.md: run Deploy on the preview branch; workflow changes there need
  Merlin's OK (they act at once).
- Not verified: whether the review job's second publish (same label, about
  40 minutes later) goes out. Check `/preview/review/` once after a run.
- One run's publish failed with "No artifacts named github-pages"; a fresh
  run worked. If it repeats, re-run rather than change anything.

## Left
- Both rooms' window "portal" light in Blender points outward (adds little).
- `A.window` in `bathroom-plan.js` is unused now.
- Older: bedroom window-seat overlap (-13 cm).
- Setup line for Merlin: `pip install bpy && npm i -g @gltf-transform/cli`;
  the Blender bake also needs `node tools/blender/plan-json.mjs bathroom >
  models/bathroom/plan.json` first (models/ isn't in git). A bake takes ~24 min.

## Files to look at first
`.github/workflows/pages.yml`, `.github/workflows/preview.yml`.
