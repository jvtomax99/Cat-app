# Phase 22: Mochi's coat, groomed

Merlin 2026-12-09, with two phone screenshots (side, walking away; front
three-quarter), at 30 fps, quality 2 and 3, fur 6 layers.

## What he asked
Refine her existing fur; keep face, markings, cream coat, dark tail, white
paws. A real long-haired colourpoint cat as the grooming reference.
1. **Tail first.** The underside breaks into scattered dark dots on the pale
   floor. A full, continuous centre; overlapping tufts from the base that
   follow the curve and sweep to the tip; a few tapered hairs soften the
   outline. Still a plume when it bends or moves.
2. **Each part its own direction and length.** Muzzle and paws short and
   smooth; cheeks swept out and a little down; chest ruff in longer soft
   sections; close along the back; swept back and down over the ribs; a
   little longer at belly and hindquarters. Chest and front legs still
   separate.
3. **Groups before strands** at phone size: less grain on the cream flank,
   subtle shading where tufts overlap, broad soft highlights along the coat.
   Same colours.
4. **Budget**: 30 fps as on his phone.
5. **Proof**: before/after from the same front and side angles, same zoom and
   render size; a short clip walking and turning in front of the bright
   window.

## How the fur works now (read first)
`dist/real-cat.js`: shell fur, `addFur` (instanced layers, 20 on a computer,
9 on a phone, fewer when the quality steps down: `furLayers`), lengths and
comb direction per body part in `furLengthsLonghair` (`FUR_LONGHAIR`), the
strands in the fragment shader (`furFragmentLong`, cells stretched along the
comb by `furStretch`, `furFar` gathers cells into locks from further off).
Quality steps: `app.js` "Quality" (`?q=0..3` fixes it).

## Likely causes, to check
- Tail dots: at 6 to 9 layers the plume (.14 long) has its layers far apart;
  the underside hairs, seen against the floor, are separate strokes with
  gaps. A solid core (inner layers mostly filled on the tail, thinning
  outward) and wider strokes on the tail should close it.
- Grain on the flank: per-hair brightness jitter and root shading at a pixel
  wide; more weight on lock-level (tuft) shading, less per hair.
- Tufts: comb direction already per part; add clumping (hairs in a tuft
  lean to its centre, tuft-level shade) in shader, no new geometry.

## Done when
Merlin, on his phone, sees a tail with a solid centre and no dots, a coat
that reads as soft groups not grain, ruff and legs separate, at the same
fps as before (`?fps`, Low Power Mode off and on). Before/after stills
(front, side) and a walk-and-turn clip at the window.

## Not in this phase
New model, new textures or bought assets, strand/card geometry (unless
shell fur can't close the tail; then ask first, it costs frames).

## Notes

### Step 1, the tail (2026-12-09)
- Before/after tool: `tools/qa/fur.mjs` (QA.md). Before set taken on build 621.
- Cause, measured: on the tail the layers are 1.5 cm apart at 9 and 2.3 cm
  at 6, and every hair was its own thin stroke, tapering to a twentieth of
  its cell at the tip. In the outer layers that leaves strokes that don't
  reach the next layer's: dots. The sag pulls the outer layers down, so it
  shows most underneath.
- Fix, in `furFragmentLong`'s part of `addFur` (tail only, where the fur is
  over about 5 cm, so the rump and the tail's root are as before): the
  inner layers (to .45 of the length) are filled, a solid centre; above
  that the hair is gathered into locks about 1 cm wide and 4 long, each
  lying on the next toward the tip and narrowing to a point, lighter along
  its middle, shaded at its edges; only the last stretch of a lock breaks
  into single hairs. No new geometry or textures.
- Cost: one frame of the tail close up, 6 layers, on the test machine
  (software 3D): 1305 ms after, 1320 before. Not yet read on Merlin's phone.
- Left for the next steps: the ring of rump fur round the tail's root (it
  was there before), points 2 and 3 of his list (each part's direction and
  length; groups before strands on the flank).

### Step 2, Merlin's second pass (2026-12-09)
His notes on build 625: keep the old tail's slimmer line, the new one's
tufts along the bend; then root, plume, chest and belly.
- Tail root: with the fur hidden (`FUR=0`) the ridge was on the model, a
  collar 13 cm out round a 5 cm tail with a groove under it. `slimTailRoot`
  draws it in to a cone and fills the groove at load; the skin's normal map
  is flattened there; the band between rump and tail takes the rump's fawn
  where the texture is dark; rump fur within about 25 cm combs toward the
  tail. The brown marking is the texture's, untouched.
- Plume: length builds to the middle (.5) and tapers 72% over the last
  third; filled to .3 (was .45); most locks end low, a few run full length.
- Locks are now a per-point value (`furLock`): the plume where long, and
  the ruff. Shorter low behind the front leg (`tuck`), upper-arm feather
  a third of what it was; belly fur fullest ahead of the hind leg (`belly`).
- Reviewer caught: rump fur round the root wrongly got locks; a slope taken
  inside a branch in the shader (could flicker on phones). Both fixed.
- Cost, tail close up, 6 layers, same picture size, two runs each: new
  1285 and 1516 ms, build 621 1319 and 1443 ms. Phone fps not yet read.

### Step 3, shine, soft tufts, soft edges (2026-12-22)
Merlin asked for "C++ and shaders". C++ was ruled out (her look is drawn by
the graphics chip; it would only add download); he picked shine and tufts.
- Soft edges, the biggest gain: every hair was cut hard at a pixel, which
  gave the speckled outline and most of the grain. `alphaToCoverage` now lets
  a hair cover part of a pixel, using the edge smoothing already on. Where
  there is none (a phone's title screen, `furSoft` 0) hairs keep a plain cut.
- Shine: `furLight` replaces three.js's matte light on her fur with a hair
  highlight, a broad band in the hair's colour and a faint pale one.
- Tufts: hair on body and ruff gathers in tufts about 2 cm wide and 13 long,
  shaded where one comes out from under the next. Strands longer and
  straighter. The ruff's own locks (step 2) are gone: they read as curls.
- Her fur draws last of the solid things (`renderOrder` 1). Must stay: the
  reviewer found the page's colour showing round her in the kitchen (11,187
  see-through pixels in a test picture; 0 after).
- Cost of the fur, 6 layers, test machine (software 3D), three rounds, new
  against build 627: 1330/1464, 1253/1340, 1290/1327 ms. Phone fps NOT read.
  If the phone is slower: raise the 0.2 cut on `furA` first.

### Step 4, her fur moves (2026-12-23)
- `swayFur` (real-cat.js, called once a frame after her movement, app.js):
  three springs follow her chest, hips and tail; the fur's shader bends the
  hair by the nearest one, tips most. All the numbers are in `SWAY`.
- Swing of a ruff hair's tip (.08 long): walking 1 cm, 2.3 at most as she
  sets off; running 2.3 to 3; never past 4. First try was half as strong
  again: too much for a coat.
- Test: `tools/qa/sway.mjs`, 8 checks, half a minute.

### Step 5, face and coat closer to a real cat (2026-12-26)
Merlin: "resemble a real cat in terms of movement and fur".
- Whiskers (`addWhiskersLonghair`): 8 on each side of the muzzle, 2 over each
  eye; they fan out with her mood, never thinner than about a pixel.
- Eyes fill the model's sockets (`FACE_LONGHAIR.eyeRadius`), lids in seal
  brown, a smooth eyeball (`eyeDome`, `headTurn`: the model's own eye is
  carved in facets that glinted). Pupils narrow by day, wide at night.
- `softenCoat`: the model's coat is carved and painted in. Body, chest, neck
  and thighs are smoothed (shape, colour, slopes), so no dark scratches and
  hard flakes. The skin is drawn from both sides: slopes on the back of a
  flake must NOT be turned round, or pale specks show.
- `FUR_GLOW` .36 tips the smoothed slopes up a little: without it chest and
  belly came out darker than before. .6 was too bright.
- A pinhole in the model beside her nose is closed (`HOLE`).
- Cost, close up, 6 layers, test machine (software 3D), new against build
  631: 1807/1820 and 1689/1957 ms a frame. Loading 13.7/13.2 and 14.5/14.6 s.
  Phone fps NOT read.
