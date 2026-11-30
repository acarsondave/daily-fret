# Handoff: theory + ear drills (branch work/theory-ear-drills, not pushed)

## What
- `src/lib/recall.ts`: SM-2-lite scheduler (pure). Due first, then weakest, then new; a miss re-queues 3 questions later (max 2). Account field `recall` (per item id), merged per item by last-answered in `syncFromRemote`; exported with the account JSON. Firestore rules unchanged.
- `note-circle` drill (`NoteCircleDrill.tsx`, `lib/theoryQuestions.ts`): families next, previous, semitone, tone, enharmonic, gap, string-name, string-number, recite-forward/backward. Config: `drill.families`. Answers from noteCircle.ts arithmetic; no E#/B#.
- `interval-ear` drill (`IntervalEar.tsx`, `lib/intervalEar.ts`, `audio/pluck.ts`): hear-and-name and sing-back (`drill.mode`), `drill.intervals` (add rows to INTERVALS for Grade 2/3), `drill.directions` up/down/harmonic. Items per (interval, direction, region). Sing-back: octave-folded, 50 cents, 350 ms hold, own MicGate.
- Score filed as `circle:<families>` / `ear:<mode>:<intervals>` (% right first try), not window-divided.
- `Task.lesson {title,url}` shown as "Watch lesson" on intro; defaults in `lib/lessons.ts` (never hides tasks).
- Wired: types, drills.ts, drillKeys, coached segments (`circle`,`ear`), PracticeOverlay, CoachedSession, TaskCreatorModal/TaskRow, moduleRoutine slot, drill-names.json.

## Checks
npm test 66 suites pass; tsc -b --force, lint, build clean; browser theoryEar 30 ok, smoke 78 ok, onboarding 26 ok (preview :4173, killed).
Shots: docs/shots/theory-ear/ (390px).

## Limits
- Lesson links: PMT notes lessons are not in curriculum data; note-circle links Understanding Music Notes (b1-504), interval-ear links P5 (et-101). justinguitar.com 403s bots, URLs unverified live.
- Coach voice clips for "Note Circle Quiz" / "Interval Ear Training" not generated (needs ElevenLabs key: `npm run voice`); until then the coach says "Up next".
- Not added to auto-built module routines; add via the editor (Circle / Ear).
- Sing-back not tried with a real voice; Safari audio untested. Coached path covered by unit test only, not browser.
