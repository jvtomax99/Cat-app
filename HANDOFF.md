# Handoff (2026-12-07)

## Goal and next step
Start phase 14b, "Long-haired Mochi moves like a cat"
(`docs/phases/13-longhair-motion.md`, ROADMAP row 14b). Merlin picked it as
next (she is the model Lettuce sees).

First step: the brief is from 2026-11-12, when she was behind
`?mochi=longhair`. She is now the default (`LONGHAIR` in `app.js`), and
phase 12 (jumps, gallop, swat, wake-up, bed) has changed the motion since.
Check what in the brief still holds (run its gait chart, old vs new), then
tell Merlin in plain words what's still wrong and which step comes first.

## Done this session
- Live build 610 (`cb3e871`): wake-up (head first, front legs, sit, a
  stretch that deepens), study bed step-in (hind legs no longer stretched).
- Phase 12 closed (`c117638`). Title re-cut skipped: phones play the
  opening film, not the 3D title sequence (Merlin's pick).
- A reviewer checked the diff; its fixes are in live build 613
  (`3b769f1`). One minor finding left: a stretch started again straight
  after a stretch doesn't sink a second time.

## Waiting on Merlin
Nothing. A phone check of 613 would be good (both builds went live
without one).

## Notes
- Deploy queue: twice today a run sat "queued" with no jobs for 40+
  minutes. A fresh dispatch of "Deploy site" on the preview branch started
  at once. A failed `deploy-pages` step ("No artifacts named github-pages")
  was a GitHub glitch; dispatch again.
- Undo for 613: roll `main` back to `cb3e871` (force push, ask first).
