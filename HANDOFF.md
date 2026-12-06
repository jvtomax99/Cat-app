# Handoff (2026-12-06): bathroom leftovers live (build 597); slow deploy not fixed

## Goal and exact next step
The baked bathroom and its leftovers are live (`MILESTONES.md`, builds 590 to
597). Next: Merlin picks between retrying the slow-deploy fix (below) and the
small items under "Left".

## Done (all live)
- 590 `7c3be7d`: the house's outside shows 4 bars on the bathroom glass, like inside.
- 592 `354255b`: bathroom rebaked, her mat .04 tall, the app's squash removed;
  clipping bathroom body PASS, tail PASS.
- 594 `39f1118`: bathroom brass shines (`shiny` option in `dist/baked-room.js`:
  a standard metal that reflects the room, its baked light added as a glow).
- 597 `c47a967`: the Deploy workflow back as it was (see below). Same app as 594.

## The slow deploy (not fixed)
- What happens: a preview-only republish (main unchanged) shows up about an
  hour late. The "site" job says "Reported success", but Pages keeps the old
  files; the "review" job's publish about an hour later does go out.
- Likely cause (fits every run on 2026-12-05/06): actions/deploy-pages labels
  each publish with main's commit (`GITHUB_SHA`), and Pages ignores a label it
  has seen within about an hour. Runs right after main moved were quick.
- Tried: `tools/pages-deploy.mjs` calling the Pages API with a label of
  `<sha>-<run>-<step>` (commit `4b01215`): Pages answered 404 Not Found, so the
  label probably has to be a real commit. Reverted (`c47a967`).
- Next idea: label with a real commit that changes, e.g. the preview branch's
  head (dispatch the workflow on that branch, if the github-pages environment
  allows it; that's a repo setting, ask Merlin first).
- `GITHUB_SHA` can't be overridden with a step `env:` (GitHub docs).

## Left
- Both rooms' window "portal" light in Blender points outward (adds little).
- `A.window` in `bathroom-plan.js` is unused now.
- Older: bedroom window-seat overlap (-13 cm).
- Setup line for Merlin: `pip install bpy && npm i -g @gltf-transform/cli`;
  the Blender bake also needs `node tools/blender/plan-json.mjs bathroom >
  models/bathroom/plan.json` first (models/ isn't in git). A bake takes ~24 min.

## Files to look at first
`.github/workflows/pages.yml`, `dist/baked-room.js`, `dist/bathroom.js`.
