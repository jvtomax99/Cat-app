# Handoff (2026-12-08)

## Goal and next step
Phase 14b, "Long-haired Mochi moves like a cat" (`docs/phases/13-longhair-motion.md`,
ROADMAP row 14b). Five changes are on preview build 619 (`6ac01c0`), none live.

Next step: a separate reviewer subagent checks the diff `3b769f1..6ac01c0`
(`dist/motion-cat.js`, `dist/motion.js`, `dist/real-cat.js`) for bugs and
broken behaviour, without seeing how it was written. Fix what it finds, push,
deploy, then ask Merlin for "Go live" (push notification first).

## Done (commits on the preview branch)
- `85a0406` Crouch 15 cm deep (was 7, looked like standing). Both cats.
- `1df83ca` Sit: front paws back under her chest (`sitBack`, from body
  length; 0 on the first Mochi).
- `9f9cbdf` No 7 mm body hop when she stops walking (`wwE`, worked out
  before the pose); a new pose carries on the body's speed (`v0`, `chV`).
- `8ff5cc8` Head steady while walking (`headSide` in `motion.js`), sway
  +-2.1 to +-0.7 cm, off for .6 s after a landing.
- `6ac01c0` Tail lag (`tailLag` in `real-cat.js`): spring on turning and
  the hips' rise and fall.
Numbers for each: the "Phase 14b" notes at the end of the phase brief.

## Left
- Reviewer check (above), then Go live.
- Merlin's phone numbers from `?fps` (asked twice, not yet sent).
- Behaviour list (brief step 6), then phase Done-when: Merlin watches clips
  of walk, run, turn, sit down, stand up, jump.
- Known small: head turn as she sits after a walk 77 to 106 rad/s2 (limit
  250); wind-up bump 68 m/s2; mantel touch-down ~80 for two frames (impact).

## Files to look at first
`docs/phases/13-longhair-motion.md` (end), `docs/QA.md` (`smooth.mjs`,
`gait-chart.mjs`; run one at a time).
