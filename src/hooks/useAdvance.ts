import { useEffect, useState } from 'react';

const AUTO_ADVANCE_SECONDS = 5;

/** Counts a coached results screen down to `onNext`. */
export function useAdvance(active: boolean, onNext?: () => void): number {
  const [left, setLeft] = useState(AUTO_ADVANCE_SECONDS);
  useEffect(() => {
    if (!active || !onNext) return;
    const deadline = Date.now() + AUTO_ADVANCE_SECONDS * 1000;
    const id = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining <= 0) {
        clearInterval(id);
        onNext();
      }
    }, 200);
    return () => clearInterval(id);
  }, [active, onNext]);
  return left;
}

