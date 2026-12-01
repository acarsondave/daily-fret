import { useCallback, useEffect, useRef, useState } from 'react';
import type { StringHint } from '../audio/detector';
import { HINT_SHOW_MS, stringHintText } from '../lib/stringHint';

/** The one-line "Almost · check the D string" a quality drill shows after a strum the engine held back. Clears itself, or on `clear`. */
export function useStringHint() {
  const [text, setText] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clear = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setText(null);
  }, []);
  const onHint = useCallback((h: StringHint) => {
    if (timer.current) clearTimeout(timer.current);
    setText(stringHintText(h));
    timer.current = setTimeout(clear, HINT_SHOW_MS);
  }, [clear]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return { hint: text, onHint, clearHint: clear };
}
