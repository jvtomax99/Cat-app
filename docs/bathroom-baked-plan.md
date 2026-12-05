# Plan: the bathroom built in Blender, with baked light (Merlin approved 2026-12-05)

## What and for whom
Merlin asked (2026-12-05) for the bathroom to get the same Blender rebuild
as the bedroom (`docs/bedroom-baked-plan.md`, live in build 576), so the
two upstairs rooms match and the bathroom looks like
`docs/house/reference-bathroom.jpg`: cream stone, a clawfoot tub with brass
feet and a tall brass tap, a walnut vanity with a stone top, brass and
opal-glass lights, a long shaggy rug, a travertine stool, soft warm light.
For Lettuce and the test group: the room she drinks, plays and naps in.

## What stays exactly as it is
- Her floor plan (`A` in `dist/bathroom.js`): tub under the window, vanity
  and basin, toilet and roll, mat, rail, plant. Her three tricks (the tap,
  the toilet roll, the nap on the mat) and `tools/qa/bathroom.mjs` 21 of 21.
- Moving parts stay built in code: the water from the tap, the toilet roll
  (it unrolls and rolls back), the door leaf. Only fixed things are baked.

## How (reusing the bedroom's pipeline)
1. Session 1: make the bedroom's pipeline shared instead of copying it:
   Blender helpers (materials, bake, export) in one file both rooms use,
   and the app's loader (`loadBaked`/`useBaked`, day/night mix, walls by
   name) moved out of `bedroom.js` into `dist/baked-room.js`. The bedroom
   must look and test the same after (`bedroom.mjs` 11 of 11, stills).
   Then `tools/blender/bathroom.py` builds the bathroom from `A`, bakes day
   and night, stills next to the reference.
2. Session 2: in the app, checks (below), preview, Merlin's phone check.

## Pieces
- Blender script: walls, floor (cream stone tiles), vanity, stone top and
  basin, tub body, toilet, rail, mirror frame, sconces, stool.
- Meshy, only if the script version looks stiff: the tub's lion feet (or
  the whole clawfoot tub), the tall brass tap. 92 credits left; about 30
  each. Runway (381 credits): the painting, if one fits.

## Done when
The bathroom's Room view, by day and by night, on Merlin's phone, has the
picture's soft warm light, cream stone, clawfoot tub and brass; she still
does all three things (`bathroom.mjs` 21 of 21, `clipping.mjs` bathroom no
worse than today); upstairs House view no more draw calls than today
(137); the bathroom adds at most 3 MB; as smooth as today.

## Not in this version
A bigger room, the walk-in shower, the double vanity,
the chair and chest (the room is too small for them without moving her
things; a later decision); reflections in the mirror (baked light can't);
water in the tub; Mochi casting shadows on the room.

## Merlin's picks (2026-12-05)
- **A tall glass wall** like the picture's, in place of the small window:
  floor to near the ceiling over the tub's length of the north wall (about
  x 12 to 16.2), slim bronze bars; the tub stands in front of it. The
  house's outside (`dist/house-shell.js`) gets the same glazing there, and
  the House view check must still pass. Its sill drops, so check her tail
  and the tub's edge against the glass (`clipping.mjs`).
- **Her floor plan stays** (toilet, tap, mat where they are).

## Risks
- The bathroom will still look less like its picture than the bedroom
  does, because the room itself is smaller and different. Show Lettuce the
  session-1 stills before session 2.
- Two baked rooms upstairs: both load when she goes up (about +1 MB more).
