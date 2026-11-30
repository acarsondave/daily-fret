# DF adopts ear-engine (branch work/ear-engine-adopt, not merged, not pushed)
- Vendored engine @ realtime-3 (4f3aa7d) in src/vendor/ear-engine: tracker, checks + closure, LICENSE, NOTICE. Sync: scripts/sync-ear-engine.mjs (--check by resolved sha). Engine main 4f16a86 changed no vendored file, so no re-sync. Why: docs/ear-engine.md.
- Flag: src/lib/earEngine.ts EAR_ENGINE_DEFAULT=true; localStorage df.earEngine 1/0. Off = old path intact.
- Review fixes: tracker sized per sample rate + fallback, mic torn down on failed start, second-note guard live at note start, sing range A2-E4 with separate :sing recall items, 50 c tolerance, one 8192 FFT per ~46 ms (30 -> 14 ms/s audio), flag-independent earKey, direct vendor imports (eager chunk unchanged).
- Tests: pitchEngineRobust, vendorEngine, intervalEar additions; CPU test uses process.cpuUsage best-of-3.
- Existing `ear:*:*:*` sing-mode recall rows (if any) are not migrated; sing history restarts under `:sing` ids.
- Before shipping: try on a real guitar + voice on a phone (only synthetic/fake-mic audio tested). A2-E4 range untuned on real singers.
- NoteFinder/Tuner hold logic not yet on engine TargetHoldTracker.
