# DF adopts ear-engine (branch work/ear-engine-adopt, not merged)
- Vendored engine @ tag realtime-3 in src/vendor/ear-engine (sync: scripts/sync-ear-engine.mjs; VENDOR.json has sha). Why: docs/ear-engine.md.
- Flag: src/lib/earEngine.ts EAR_ENGINE_DEFAULT=true; localStorage df.earEngine 1/0. Off = old path intact.
- New: enginePitch.ts, secondNote.ts (moved from pitch.ts), checkSungQuestion, P8 singable in sing mode, tests/pitchEngine.test.mjs.
- Changed test: browser/theoryEar.mjs intro text; intervalEar.test.mjs old-path cases pass octaveAware=false.
- Gate: npm test 68/68 (one earlier run showed 1 suite failing once, not reproducible in 2 reruns; cause not identified), tsc -b --force, lint, build OK; browser tuner, smoke, onboarding, theoryEar pass; noteFinder pass (long suite, ~6 min).
- Before shipping: try on a real guitar + voice on a phone (only synthetic/fake-mic audio tested here). Interval sing-back voice tolerance 60 c is untuned on real singers.
- NoteFinder/Tuner hold logic not yet moved to engine TargetHoldTracker.
