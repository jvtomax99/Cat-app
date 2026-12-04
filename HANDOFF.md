# Handoff (2026-12-04): baked bedroom, session 1 done; waiting on Merlin

## Goal and exact next step
Merlin wants the bedroom to look like `docs/house/reference-bedroom.jpg`
(plan: `docs/bedroom-baked-plan.md`). Session 1 (Blender build + bake +
stills) is done. **Next: Merlin looks at the stills and picks the bed and
chair route; then a short polish pass on the furniture, then session 2 (load
it in the app).** Show the stills to Lettuce before session 2 (plan's risk).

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
- Furniture is the gap, not light: bed and chair are stand-ins, the
  headboard is a box, pillows plain, no fringe on the throw, bench not
  arched. Bed and chair route waits on Merlin (options below).
- The bath doorway renders pure black (dark stand-in behind it); give it
  the bathroom's colour or a dim lit plane.
- Session 2 per plan: GLB export (gltfpack, meshopt), lightmaps to webp,
  three.js loader with day/night mix, walls by name into `H.walls`.
- Setup script line for Merlin (cloud installs vanish): `pip install bpy`.

## Bed and chair options (researched 2026-12-04, pages checked)
- Bed: keep it built in Blender (free; recommended: the platform and
  headboard are simple shapes, the cloth duvet already works). Paid:
  CGTrader "Boucle Upholstered Platform Bed" $5.60, ~680k polys, Royalty
  Free. Free: Sketchfab "Modern bed" (ArchVibe 3D), CC-BY, 342k.
- Chair: Meshy (allowed for soft pieces, assets.md; recommended), Poly Haven
  "Mid Century Lounge Chair" (CC0, 6k tris, swivel recliner: looser fit),
  CGTrader "Lounge Chair Moveis Pailar" $3.50 (184k, real maker's name),
  CGTrader "Toto Lounge Chair" $3 (glTF, unverified sling).
- Paid models: rule 9 says paid files only in private repos; this repo is
  public and the served GLB would hold the mesh. Ask Merlin before buying.

## Files to look at first
`tools/blender/bedroom.py`, `docs/bedroom-baked-plan.md`,
`dist/bedroom-plan.js`, `dist/bedroom.js`, `dist/real-cat.js:317`.
