import { useCallback, useEffect, useRef, useState } from 'react';
import type { StringHint } from '../audio/detector';
import { HINT_SHOW_MS, stringHintText } from '../lib/stringHint';

/** The one-line "Almost · check the D string" a quality drill shows after a strum the engine held back. Clears itself, or on `clear`. */
export function useStringHint() {
  const [text, setText] = useState<string | null>(null);
  const [beat, setBeat] = useState(0); // flips on every hint, so the live region's text changes even when the words repeat
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clear = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setText(null);
  }, []);
  const onHint = useCallback((h: StringHint) => {
    if (timer.current) clearTimeout(timer.current);
    setText(stringHintText(h));
    setBeat((b) => b + 1);
    timer.current = setTimeout(clear, HINT_SHOW_MS);
  }, [clear]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  // A polite live region announces only a CHANGE of text; the same hint twice in a row ("Got it · next time mute the low E string") would be
  // silent the second time. Alternating a zero-width space makes each hint a change without altering what is read aloud.
  const live = text === null ? '' : beat % 2 === 0 ? `${text}\u200B` : text;
  return { hint: text, live, onHint, clearHint: clear };
}
