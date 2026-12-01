// Which chord path runs in the closed-set chord drills: the ear-engine ChordVerifier (src/audio/engineChords.ts)
// or the original in-house detector alone.
//
// One switch, so rolling back stays one edit (or one localStorage key) away. See docs/engine-chords.md.
//   localStorage 'df.engineChords' = '1' -> engine, '0' -> legacy; anything else -> ENGINE_CHORDS_DEFAULT.

export const ENGINE_CHORDS_DEFAULT = true;
const KEY = 'df.engineChords';

export function engineChordsOn(): boolean {
  try {
    const v = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
    if (v === '1') return true;
    if (v === '0') return false;
  } catch {
    // storage blocked: fall through to the default
  }
  return ENGINE_CHORDS_DEFAULT;
}
