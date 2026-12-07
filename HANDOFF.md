# Handoff (2026-12-07): fast preview deploys, deeper window seat; all live (606)

## Goal and exact next step
Live and preview are build 606 (`fb6fc1b`, `MILESTONES.md`). Next: Merlin picks one of the items under "Left".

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
- `48cf5cf`: publish failed 3 of 4 runs ("No artifacts named github-pages":
  deploy-pages asked 0.3 s after the upload, before GitHub listed it). Each
  publish now waits until the upload is listed. First run after: preview 602.
  `main`'s copy of pages.yml lacks this until the next Go live.

- Tidy-ups: bathroom plan's unused `window` removed; window-seat landing
  spot 15 cm further from the wall (paw into the wall 16 cm, now under 3;
  her head still touches the window's bronze frame about 6 cm as she lands).
  Checked: `npm run check`; `bedroom.mjs` 11 of 11; clipping bedroom (seat).

- Window seat 1.5 deep (was 1.0), her spot 85 cm from the wall; bedroom
  rebaked. She sits fully on it. Checked: `bedroom.mjs` 11 of 11; clipping
  (seat) body worst -1.8 cm (elbow on the cushion), wall and frame clear.

## Left
- Both rooms' window "portal" light in Blender points outward (adds little).
- Setup line for Merlin: `pip install bpy && npm i -g @gltf-transform/cli`;
  the Blender bake also needs `node tools/blender/plan-json.mjs bathroom >
  models/bathroom/plan.json` first (models/ isn't in git). A bake takes ~24 min.

## Files to look at first
`.github/workflows/pages.yml`, `.github/workflows/preview.yml`.
