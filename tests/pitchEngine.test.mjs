// The whole pitch suite again, against the ear-engine detector (EnginePitchDetector).
// pitch.test.mjs is the in-house path; this proves the engine path meets every same assertion.
process.env.EAR_DETECTOR = 'engine';
await import('./pitch.test.mjs');
