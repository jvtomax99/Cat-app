# Phase 13b: the long-haired Mochi moves like a cat

Merlin (2026-11-12): "improve the movement and behavior of the new model.
The goal is to make it look like a natural cat as much as possible. I want
fluid movements." She is in the app behind `?mochi=longhair`
(`docs/mochi-longhair/README.md`); the first Mochi must not change.

## What is known (measured, `tools/qa/gait-chart.mjs`, first line of output)
|  | first Mochi | long-haired |
|---|---|---|
| hip joint height | 0.506 | 0.572 |
| shoulder joint height | 0.523 | 0.553 |
| hips apart (L to R) | 0.279 | 0.190 |
| shoulders apart | 0.238 | 0.171 |
| body length (front to hind paws) | 0.877 | 0.764 |

She is taller on her legs, much narrower and shorter in the body. The walk,
trot, gallop, jumps, poses and paw "homes" were tuned on the first Mochi's
numbers (phases 07 and 12), so on her they are off before any style
question. Seen so far: hind legs trail behind when standing, the crouch
kicks a hind leg back, sitting is rough. The rest of the gait chart (footfall
timing, stretch, bob and sway) had not finished when this was written: run
it first, old and new, walk and `RUN=1`, with
`FLAGS='&mochi=longhair&intro=0'` (one at a time: four at once take over
20 minutes).

## Plan, in this order (measure, change one thing, measure, show a clip)
1. **Frame rate first.** Fluid needs frames. She is 93,000 triangles plus
   the fur shells, and her weights are worked out at load for 140,000
   points. Time the load and the frame time on a phone-sized view
   (`&frames` shows the frame time). If she is slow, nothing else will look
   fluid: fewer shells, or weights worked out once and saved in a file.
2. **Proportions.** Find every number in `motion-cat.js`, `motion.js` and
   `POSES` (`real-cat.js`) that is a length in the first Mochi's body
   (stride, paw homes, hip and shoulder height, track width, reach caps)
   and make it come from her own bones, so both cats use one code path.
   Check the bone table again while there: her bones were placed by eye
   inside thick fur (hips at y .08), the joint heights above depend on it.
3. **Poses.** Stand (hind legs under her), sit (haunches tucked, front legs
   straight), crouch, loaf, sleep curl, on her proportions. Neutral light,
   `rig-check.html?rig=2&model=longhair`.
4. **Gaits.** Walk, trot, gallop footfalls against the targets in
   `docs/QA.md`; stretch under 2 cm; no paw slide.
5. **Fluid.** A number for it: frame-to-frame change of speed (jerk) of the
   head, chest and hips through walk, turn, sit down, stand up, jump. Then:
   eased starts and stops, weight shift before a step, the spine and
   shoulder blades following, the head held steady, the plume tail lagging
   and settling. No pose may pop.
6. **Behaviour.** List what she already does on her own (`SPEC.md`,
   `app.js` idle code) and what real cats do that she doesn't (slow blink,
   ear swivel toward a sound, stretch after sleep, look before a jump,
   grooming bouts). Show Merlin the list; new ones go to "Later" unless he
   says now.

## Not in this phase
New rooms or interactions; her fur, eyes, mouth and whiskers (the fur chat);
replacing the first Mochi (needs "Go live").

## Missing, said plainly
There are no animation recordings of a real cat for her (no motion capture,
no hand-made clips): every movement is worked out in code. That is why the
first Mochi took phases 01, 07 and 12, and it sets how natural she can get.

## Done when
Merlin watches clips of walk, run, turn, sit down, stand up and a jump (and
her on the preview link on his phone) and says they are fluid; gait numbers
within the `docs/QA.md` targets; the first Mochi's numbers unchanged.

## Done so far (2026-11-12)
- **Her joints** are at the first Mochi's heights (`BONES_LONGHAIR`): walk
  and run footfalls now match the first Mochi's chart; before, her front left
  paw took catch-up steps through most of a running stride.
- **`tools/qa/smooth.mjs`** measures jolts. It showed the two cats move alike,
  and three jolts in the shared code, now eased (they change both cats):
  1. Stopping dead on arrival (`app.js`, the walk): she eases down (+.06 in
     place of +.2) and the last of her speed dies away over a couple of
     centimetres. End of a run, change of speed at the head: 86 to 48 m/s2
     (first Mochi), 71 to 74 on her (not better: look at why).
  2. The body's tilt in a jump snapped to the arc's slope in one frame
     (`motion-cat.js`): now a spring. Turning change 1990 to about 430 rad/s2.
  3. A jump went from still to full speed in one frame and stopped the same
     way (`app.js`, `brain.jump`): a push-off over the first sixth and a
     landing over the last eighth. Head 1790 to about 580 m/s2, hips 820 to
     about 390. The rig also lets the floor's lift go with a spring
     (`motion.js`).
- **Second round, from the frame data (`OUT=` of `smooth.mjs`):**
  4. Every turn started at full pace in one frame (her hips whipped
     sideways turning round on the mantel): turns now gather pace and ease
     off (`TURN_ACC`, 40 rad/s2, `app.js`).
  5. Landing, the floor contact came a frame late (her speed read as
     walking) and her body popped up 5 cm: contact holds for .6 s after any
     time in the air, and her body stays above her root's level in the air
     (`bodyFloor`, `motion.js`, `motion-cat.js`).
  6. The landing dip was applied all at once (her head dropped 16 cm in one
     frame): eased in over .07 s. The landing's last eighth became a sixth,
     down to 15% of her speed.
  7. Stopping: she slows over the last centimetres before her old stopping
     spot (6 cm short of the target), so reach is as before.
- **Numbers now** (worst change of speed, m/s2; both cats alike): jump 225
  (was 1790), walk and sit down 25 to 40, stop after a run 36 (first Mochi;
  was 86). Body's worst change of turning in a jump: about 140 to 290
  rad/s2 (was 1990). Reach (`eat-reach.mjs`): bowl .10, fountain .35,
  salmon .09, faucet .02 (run with `ONLY=` each: run in one go, the faucet
  check moves her while the salmon one is still playing out and fails).
  Walk chart of the first Mochi unchanged.
- Not done: the 73 m/s2 at the head at a full run on the long-haired Mochi
  (frames 551-552 of the trip: her sideways speed drops to zero in a frame,
  probably the furniture push-out as she passes something), the 250 rad/s2
  head turn as the first Mochi sits down, what the 225 in a jump is (the
  push-off is 165 for six frames by design), frame rate on a phone, poses,
  the behaviour list, `legs.mjs` and `vacuum.mjs` after these changes.

## Phase 14b, 2026-12-07 (she is now the default)
- Gait chart again, both cats, walk and run: footfalls on target (LH 0,
  LF .25, RH .5, RF .75), no catch-up steps, no stretch; paw homes already
  follow her narrower, shorter body. Gaits need no work for now.
- Poses in the app (feet planted): stand and loaf good (hind legs no longer
  trail). Crouch was 7 cm down and looked like standing: now 15 cm (both
  cats; jump numbers unchanged but one wind-up frame, head 38 to 68 m/s2).
  Sit: her front paws were ahead of her chest (slump): they now come back
  by her body's shortfall against the first Mochi (`sitBack`, 10 cm on
  her, 0 on the first Mochi). Sitting down, head worst 31 to 41 m/s2.
- Rig-check poses (`rig-shots.mjs`) are not what the app shows: the app
  plants the paws. Judge poses in the app.
- Fluid, round 1 (2026-12-08, `smooth.mjs`, head, worst m/s2): her body
  hopped 7 mm in one frame whenever she stopped walking (walk blend read a
  frame apart by the pose and the body height; now worked out first and
  eased, `wwE`). A new pose now picks up the speed the body had (`v0`,
  hands over in about .1 s) instead of starting from a standstill.
  Wind-up 68 to 18, stop after a run 76 to 41, landing into a sit 69 to
  42, landing on the floor 55 to 37, walk stop chest 26 to 15. First
  Mochi's walk chart unchanged. Left: the touch-down on the mantel (~80
  for two frames: an impact), the push-off (by design).
- Fluid, round 2: her head swayed +-2.1 cm with each step (the chest's
  rock and the spine's yaw carried it; hips only +-.6). The neck now swings
  against it (`headSide` in `motion.js`, like `headLevel` for the gallop),
  toward a slow average so turns and looks still come through; off for .6
  s after a landing. Head sway +-.7 cm (both cats); walk and sit down, head
  worst 41 to 18 m/s2. Head turn as she sits after a walk 77 to 106 rad/s2
  (limit 250).
- Tail: it was a wave fixed to her hips. Now it has weight (`tailLag`,
  `real-cat.js`): a slightly bouncy spring on her turning and her hips'
  rise and fall; the tip trails a turn by up to about 15 degrees walking,
  19 running (reviewer: the old turn lag counted turns twice; now walking
  uses the spring alone, the run's extra is capped at .6; was 21 and 26), droops as she jumps up and lifts on the way down (about 30 degrees).
  Side views barely show it; seen from behind or above.
- Merlin's phone (`?fps`, 2026-12-09, iPhone, Low Power Mode on: yellow
  battery): 30 fps, slowest frame 41 to 54 ms, quality had stepped down to 2
  and 3 (fur 6 layers, not 9). Low Power Mode caps Safari at 30 fps, so this
  is a ceiling, not the app's speed. Next: the behaviour list (step 6).
- Reviewer check (3b769f1..6ac01c0): nothing serious. Fixed: turns counted
  twice in the tail (above); after a hitch or a hidden tab the tail spring
  starts again instead of one flick. Beg checked in the app: raised paws
  clear of her chest with `sitBack`.

### Closer to a real cat (2026-12-26)
- Track (`TRACK`, motion-cat.js): walking straight, her paws come in toward
  one line, 4.1 cm from the middle instead of 7. Off when turning, at a run,
  and on narrow ground. Footfalls unchanged.
- Shoulder blades swing and lift more; breathing a little deeper; at rest her
  weight shifts slowly (`drift`, `restW`).
- Head on springs (`turnTo`, app.js): sitting down after a walk, head turn
  worst 106 to 41 rad/s2; run and stop, chest 50 to 33, hips 41 to 22 m/s2.
- Idle glances (`brain.idleLook`): over half a minute sitting she looks off
  into the room and back (up to 30 degrees); before, her head never moved.
  Her body doesn't turn for a glance. Ears turn one at a time, near ear first.
- Tail: at ease it lies still, with a slow sweep or a flick of the tip now
  and then; walking, it swings once a stride. It used to jump 95 degrees in
  one frame when a greeting began or ended (`tailUp` was on or off): now it
  swings there (`tailNow`, motion-cat.js), 4 degrees a frame. Furniture can
  still want a joint elsewhere at once: at most 13 rad/s (`tailWas`, motion.js).
  Worst turn of a joint in one frame, walking, jumping, going to sleep: 106,
  138 and 177 degrees before, 12 now. The price: the tip brushed a kitchen
  chair by 3 cm for a moment in one 40 s run.
- Reviewer check (41484ee..47981f8), fixed: four whiskers rooted inside her
  head, the tail still jumping up to 37 degrees, the first Mochi's pupils
  changed too, a body turn already under way following a glance, idle sway
  and flicks with Reduce Motion on, whiskers set up again every frame.
- Jumps: next section. Paws still slide a few cm
  when she sets off while turning, as before.

### Jumps (2026-12-26)
What was wrong, on film (`tools/qa/jump.mjs`): all four paws let go of the
floor in the frame the jump began, so she floated up in her standing pose,
legs hanging; she fell at 1.4 times her own gravity; coming down, all her
speed went in the last frame or two.
- The path (`jumpArc`, `jumpAt`, app.js) is now push, flight, landing: speed
  gained and lost on a smooth curve, nothing but gravity between. The mantel
  takes .68 s (was .55).
- Paws (`jumpPaw`, motion-cat.js): hind paws stay planted until the legs are
  straight (4 to 5 frames), trail, then tuck up; front paws fold under her
  chest, reach, touch down 2 to 5 frames before the hind ones and stay there.
- Body: tips up along the path (front end starts just before she goes), nose
  down to meet the floor, folds into the crouch as she lands.
- Worst change of speed, mantel up and down (`smooth.mjs`): head 207 to 148,
  chest 199 to 134, hips 198 to 156 m/s2. What is left is the push itself: the
  height sets the speed she needs, her leg length how little way she has to
  get it. "Frames over the limit" (30) stays about 70 and is no use for a
  jump: gravity for her size is 32, so every frame of a true fall counts.
  `jump.mjs` takes gravity off.
- Same for the first Mochi (one code path): head 202 to 220 coming down from
  the mantel, the rest better.
- Reviewer check, fixed: jumping off the vacuum dragged her paws along; leaping
  out of a run, a hind paw could push on thin air.
- Seen, not from this: walking over one spot in the study a leg stretches up to
  8 cm (`legs.mjs`; 8.7 in build 637).

### Resting and washing (2026-12-26)
What was wrong, on stills: lying down she looked like a low-standing cat, hind
leg out to the side, front paws out, head up while asleep, tail straight out
behind; washing was one paw to the mouth, over and over.
- Her own resting poses (`POSES_LONGHAIR`, motion-cat.js; the first Mochi keeps
  `POSES`): loaf with paws tucked away, upright sit, curled sleep with her chin
  down, belly-up with loose paws, a deeper stretch.
- Tail (`tailAround`, `drapeTail` in motion.js): it used to spend most of its
  length going straight back before it curved; now it sets off to the side and
  comes round her.
- Settling: an elbow or knee touching the floor on its way past lifted her
  whole body in one frame. The lift now eases (`softLift`): worst change of
  speed going down into a loaf 95 to 5 m/s2, getting up off her back 181 to 11.
- Washing (`washNow`, app.js): licks a paw and wipes it down her cheek, or
  turns to lick her side (pose `lick`; on the floor, washes over 2 s). The paw
  is put down gently (2670 to 55 m/s2).
- A shake that runs from head to hips (`shakeOut`): after a brush, a wake-up
  stretch, a drink at the tap, now and then by herself.
- Checked: first Mochi's numbers identical (`?mochi=first`); furniture brushes
  in 60 s of study life 18 (22 before), kitchen 0; mouth reaches bowl,
  fountain, salmon and tap.
- Reviewer check, fixed: asleep, her face was turned away from you (she now
  lies turned by `CURL_TURN`, app.js, in the bed and the tent); from a loaf she
  snapped up to wash her side; the wake-up shake never ran; far pats fell short.

### Setting off, stairs, vacuum, bed rim (2026-12-26)
All of it for the long-haired Mochi only; the first Mochi's `smooth.mjs` and
`legs.mjs` print the same numbers as before, to the digit.
- Paws sliding as she set off turning (`setoff.mjs`, one paw up to 23 cm): the
  stride began wherever her last walk ended, and slow steps swung in slow
  motion, so three paws were up and the fourth was dragged. Now the stride
  starts with the paw furthest out of place (else the outside hind one), a
  paw is up for at most .36 s (`SWING_MAX`), and a planted paw may trail a
  little further while its leg still reaches. Slide while walking, `legs.mjs`,
  seeds 777 and 5: 99 and 118 cm before, 10 and 7 after.
- Stopping with a paw in the air it jumped 10 to 15 cm in one frame: it is now
  set down from where it is.
- Stairs: at rest she hung in the air, tipped down the slope, paws 40 to 90 cm
  off the steps. Now she turns along one step and settles on it (`treadAt`,
  hall.js; `brain.stair`, app.js); no curling up, rolling over or side
  washing there. While she turns, a leg still stretches up to 19 cm for under
  a second (52 before).
- Stairs, older: at the foot of the upper flight her body popped up 42 cm in
  one frame and a paw flew off by metres (`rampAt` began at the step's edge,
  not half a tread before it; `easeFoot`, not for the first Mochi).
- Vacuum: sat on it, her back end hung in the air behind. Her middle is now
  over its middle (`rideOffset`, app.js).
- Bed rim (`bed-rim.mjs`): she sinks a little when a leg runs short (`sag`,
  motion-cat.js). Worst stretch 9.8 to 5.7 cm, over 2 cm 3.7% to .7% of frames.
- Left: turning round on the counter as she sits, a front leg stretches 6 cm;
  chasing the toy, paws still slide (`legs.mjs`, play, 35 cm in 2 minutes).
- Reviewer check, fixed: "Go now" to an upstairs room while she sat on a step
  put her downstairs; stopped on the bottom step going up she never settled;
  the hall flickered between floors as she settled half way up the upper flight.

## Chasing the toy, on the stairs (2026-12-26, second round)
Long-haired Mochi only; the first Mochi moves as before.
- Chasing: nearly all the sliding was her turning on the spot after the toy
  (up to 8 rad/s, no limit; every other turn had one). Now `PIVOT` in app.js:
  2.6 playing, 3 lining up a pounce, and slower still while a planted paw
  waits for its step (`motion.tight`). `tools/qa/chase.mjs`, three playtimes:
  161 cm of slide in build 643, 67 in 648, now 6 (worst one 1.8 cm).
- Walking down the stairs she floated: her height was read 55 cm behind her
  middle (right for the first Mochi), her hips are 32 cm back. Up, she waded
  in the steps. Now `STAIR` in app.js; her front paws aim under her tilted
  shoulders (`tiltCos`), nearer still going down (`DOWN_IN`), land near the
  middle of a step (`ctl.tread`), and she sinks till a short leg reaches.
  `tools/qa/stairs-walk.mjs`: her real paws over the step, going down, usually
  53 cm front and 32 hind, now 1 and 2. stairs.mjs never saw it: it checks
  where paws should be, not whether her legs get there.
- A run at 20 frames a second: a lifting paw trailed 10 cm behind its leg for a
  frame (new in 648). Gone.
- Petting, brushing and swatting on a step: `tools/qa/stairs-care.mjs`.
- Left: setting off from a step, and stopping half way up to be petted, a paw is
  up to 28 cm off for under a second; swatting at the ball, 5 cm of stretch.
- Reviewer check, fixed: her body popped 13 cm in one frame at the top of the
  upper flight (new; `TOP_EASE` in hall.js, and stairs.mjs now checks for it);
  running down, a stepping paw shot up 70 cm in one frame (`swing.from` was
  begun again from the air).
