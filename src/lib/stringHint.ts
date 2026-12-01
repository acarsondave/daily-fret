// What a quality drill says when the engine held a strum back for one string (reason 'wrong-string').
// Strings are numbered 6 = low E ... 1 = high e. The copy stays one short line; a string is named only when the engine is
// confident about WHICH one (HINT_NAME_AT), otherwise the line is the generic "check your strings".

import type { StringHint } from '../audio/detector';
import { STRING_NAMES } from '../audio/engineChords';
import { getChordShape } from '../data/chordShapes';

/** A suspect string is named in the hint from this confidence up. */
export const HINT_NAME_AT = 0.9;
/** How long the hint stays up unless the next placement or chord clears it first. */
export const HINT_SHOW_MS = 2600;

export function stringHintText(h: StringHint): string {
  const top = h.suspects[0];
  const name = top && top.confidence >= HINT_NAME_AT ? STRING_NAMES[top.string] : undefined;
  if (h.accepted) {
    // Counted anyway: the player has hit the same fault repeatedly. Say what to fix, not that they failed.
    if (!name) return 'Got it · check your strings next time';
    return top!.kind === 'extra' ? `Got it · next time mute the ${name} string` : `Got it · next time check the ${name} string`;
  }
  if (!name) return 'Almost · check your strings';
  return top!.kind === 'extra' ? `Almost · mute the ${name} string` : `Almost · check the ${name} string`;
}

/** The fret shapes a drill DISPLAYS for these chords, for the engine to verify exactly. Chords with no diagram are left out (any voicing). */
export function displayedShapes(chords: readonly string[], grip?: 'two-finger'): Record<string, readonly number[]> {
  const out: Record<string, readonly number[]> = {};
  for (const c of chords) {
    const s = getChordShape(c, grip);
    if (s) out[c] = s.frets;
  }
  return out;
}
