import { useCallback, useEffect, useRef, useState } from 'react';
import { ChordCapture } from '../audio/capture';
import { applyDrillOptions } from '../audio/captureReuse';
import type { MicRouteState } from '../audio/micStream';
import type { DetectorHandlers } from '../audio/detector';
import type { Shapes } from '../audio/engineChords';
import type { LearnedTemplates } from '../audio/chords';
import { getPreferredMicId, setPreferredMicId } from '../audio/micDevice';

export type DetectorStatus = 'idle' | 'requesting' | 'running' | 'error';

type StartOptions = { restrictTo?: string[]; target?: string | null; offset?: number; templates?: LearnedTemplates; shapes?: Shapes | null; stuckAfter?: number; opening?: readonly string[] | null };

// Owns a single ChordCapture instance for a component. Handlers are read
// through a ref so the latest closures (and component state) are used without
// tearing down the audio graph.
export function useChordDetector() {
  const captureRef = useRef<ChordCapture | null>(null);
  const handlersRef = useRef<DetectorHandlers>({});
  const optionsRef = useRef<StartOptions | undefined>(undefined);
  const [status, setStatus] = useState<DetectorStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  // What the input is actually doing, as opposed to whether opening it worked.
  // `status` answers the second and cannot answer the first: a capture that
  // started cleanly and then had its microphone revoked stays 'running'
  // forever. Null until a capture has been opened.
  const [route, setRoute] = useState<MicRouteState | null>(null);

  const setHandlers = useCallback((handlers: DetectorHandlers) => {
    handlersRef.current = handlers;
  }, []);

  // Resolves to true once the mic is live, false if access failed/was denied.
  const start = useCallback(async (
    handlers: DetectorHandlers,
    options?: StartOptions,
  ): Promise<boolean> => {
    handlersRef.current = handlers;
    optionsRef.current = options;
    if (captureRef.current?.running) {
      applyDrillOptions(captureRef.current, options);
      setStatus('running');
      return true;
    }
    setStatus('requesting');
    setError(null);
    setRoute(null);

    const capture = new ChordCapture();
    captureRef.current = capture;
    try {
      await capture.start({
        deviceId: getPreferredMicId() ?? undefined,
        restrictTo: options?.restrictTo,
        target: options?.target,
        shapes: options?.shapes,
        stuckAfter: options?.stuckAfter,
        offset: options?.offset,
        templates: options?.templates,
        onChord: (e) => handlersRef.current.onChord?.(e),
        onHint: (h) => handlersRef.current.onHint?.(h),
        onStall: (v) => handlersRef.current.onStall?.(v),
        opening: options?.opening,
        onOnset: (e) => handlersRef.current.onOnset?.(e),
        onLevel: (e) => handlersRef.current.onLevel?.(e),
        onRouteChange: setRoute,
      });
      // Opening a microphone is several awaits long, and the drill can be left,
      // or restarted on another device, inside them. Only the capture still in
      // the ref may report, and it must report `false` when it is not: a drill
      // that hears `true` from an open it has already abandoned goes on to start
      // a run clock nothing will ever clear, and files that run's count when it
      // runs out.
      if (captureRef.current !== capture) return false;
      setStatus('running');
      return true;
    } catch (err) {
      if (captureRef.current !== capture) return false;
      captureRef.current = null;
      setRoute(null);
      setStatus('error');
      setError(
        err instanceof Error ? err.message : 'Microphone access was denied.',
      );
      return false;
    }
  }, []);

  // Switch the active input device. Persists the choice and, if a capture is
  // live, restarts it on the new device with the same handlers/restriction.
  const switchDevice = useCallback(async (deviceId: string): Promise<void> => {
    setPreferredMicId(deviceId);
    if (!captureRef.current?.running) return;
    const handlers = handlersRef.current;
    const options = optionsRef.current;
    const prev = captureRef.current;
    captureRef.current = null;
    await prev.stop();
    await start(handlers, options);
  }, [start]);

  const setRestrict = useCallback((chords: string[] | null) => {
    captureRef.current?.setRestrict(chords);
  }, []);

  const setTarget = useCallback((chord: string | null) => {
    captureRef.current?.setTarget(chord);
  }, []);

  // A capo changed while a drill runs (the settings UI). Remembered in the options too, so a device switch restarts with it.
  const setOffset = useCallback((offset: number) => {
    if (optionsRef.current) optionsRef.current = { ...optionsRef.current, offset };
    captureRef.current?.setOffset(offset);
  }, []);

  const stop = useCallback(async () => {
    const capture = captureRef.current;
    captureRef.current = null;
    setStatus('idle');
    setRoute(null);
    await capture?.stop();
  }, []);

  useEffect(() => {
    return () => {
      void captureRef.current?.stop();
      captureRef.current = null;
    };
  }, []);

  return { status, route, error, start, stop, setHandlers, setRestrict, setTarget, setOffset, switchDevice };
}

export type ChordDetectorApi = ReturnType<typeof useChordDetector>;
