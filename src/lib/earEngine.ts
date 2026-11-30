// Which pitch path runs: the ear-engine (src/vendor/ear-engine) or the original in-house YIN.
//
// One switch, so the old path stays one edit (or one localStorage key) away. See docs/ear-engine.md.
//   localStorage 'df.earEngine' = '1' -> engine, '0' -> legacy; anything else -> EAR_ENGINE_DEFAULT.

export const EAR_ENGINE_DEFAULT = true;
const KEY = 'df.earEngine';

export function earEngineOn(): boolean {
  try {
    const v = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
    if (v === '1') return true;
    if (v === '0') return false;
  } catch {
    // storage blocked: fall through to the default
  }
  return EAR_ENGINE_DEFAULT;
}
