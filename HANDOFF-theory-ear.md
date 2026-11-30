# Handoff: theory + ear drills (branch work/theory-ear-drills, not pushed)

## What
- `lib/recall.ts`: SM-2-lite. Right answers before due earn no streak/growth. Items validated (`sanitizeItem`); malformed remote items dropped/clamped. `mergeRecall` is per item (last answer wins) and runs in BOTH branches of `syncFromRemote`; initial upload is `merge:true`.
- `note-circle`, `interval-ear` drills (hear-and-name, sing-back; families/intervals/directions in `drill`).
- Sing-back checks the note NAME only: P8 and harmonic excluded (`playedEar`), mic muted while root/replay sounds, level meter + state text.
- Score key `ear:<mode>:<intervals>:<directions>` from the PLAYED config; TaskRow reads both modes' keys.
- One run = one write: `recordRecallRun` (score + schedule + tick). Answered quiz at 0% is filed (`scored:true`) and completes, overlay and coached.
- Lessons (`lib/lessons.ts`, owner-verified): note-circle -> PMT notes module; interval-ear -> Ear Training Grade 1; results link follows the missed interval (P5 -> et-101).

## Checks
npm test 67 suites pass; tsc -b --force, lint, build clean. Browser on preview 4173: theoryEar 33, smoke 78, onboarding 26, coached 22 ok. Shots: docs/shots/theory-ear (390px).

## Limits
- Coach voice clips for the two drill names not generated (`npm run voice`, needs ElevenLabs key).
- Not in auto-built routines; add via the editor.
- Sing-back untried with a real voice; Safari audio untested. Coached path for these drills is unit-tested only.
- An offline write can still overwrite a same-id remote item until the next snapshot merge.
