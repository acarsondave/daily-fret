import { useEffect, useRef, useState } from 'react';
import { CameraIcon } from '../icons';
import { posterFor } from '../../media/posterFrames';
import { readRecording } from '../../media/storage';
import type { Recording } from '../../media/types';

/**
 * A clip's still, decoded only when the tile is near the viewport because decoding costs a video
 * element, a seek and a canvas draw. The first decode is cached to disk. If no still can be made
 * (missing bytes, unsupported container) the mark is shown and the row still works.
 */
export function PosterTile({ recording, alt }: { recording: Recording; alt: string }) {
  const [poster, setPoster] = useState<string | null>(null);
  const [settled, setSettled] = useState(false);
  const holderRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = holderRef.current;
    if (!node) return;

    let cancelled = false;
    const decode = () => {
      posterFor(recording, (r) => readRecording(r.location)).then((frame) => {
        if (cancelled) return;
        setPoster(frame);
        setSettled(true);
      });
    };

    if (typeof IntersectionObserver !== 'function') {
      decode();
      return () => { cancelled = true; };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        decode();
      },
      // A screen's worth of lead time, so scrolling at a normal speed meets
      // stills that are already there rather than watching them arrive.
      { rootMargin: '600px 0px' },
    );
    observer.observe(node);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [recording]);

  return (
    <span ref={holderRef} className="poster" aria-hidden={!poster}>
      {poster ? (
        <img className="poster-img" src={poster} alt={alt} loading="lazy" decoding="async" />
      ) : (
        <span className={settled ? 'poster-blank is-settled' : 'poster-blank'}>
          <CameraIcon size={18} />
        </span>
      )}
    </span>
  );
}
