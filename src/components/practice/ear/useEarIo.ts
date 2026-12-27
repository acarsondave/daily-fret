// Joins the exercises (src/ear/stages.ts) to this app's speaker and microphone.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EarListener } from '../../../audio/earListener';
import { loadEarNotes, playEarNotes } from '../../../audio/earNotes';
import type { EarIo } from '../../../ear/stages';

export type MicState = { is: 'off' | 'asking' | 'on' } | { is: 'failed'; why: string };

export function useEarIo() {
  const listener = useRef<EarListener | null>(null);
  const sounding = useRef<(() => void) | null>(null);
  const [mic, setMic] = useState<MicState>({ is: 'off' });

  const stop = useCallback(() => {
    sounding.current?.();
    sounding.current = null;
    listener.current?.deafFor(0);
  }, []);
  const closeMic = useCallback(() => {
    listener.current?.close();
    listener.current = null;
    setMic({ is: 'off' });
  }, []);
  const openMic = useCallback(async (): Promise<boolean> => {
    if (listener.current) return true;
    const mine = new EarListener();
    listener.current = mine;
    setMic({ is: 'asking' });
    try {
      await mine.open((route) => {
        if (route !== 'closed' || listener.current !== mine) return;
        listener.current = null;
        setMic({ is: 'failed', why: 'The microphone stopped.' });
      });
      if (listener.current !== mine) return false;
      setMic({ is: 'on' });
      return true;
    } catch (error) {
      if (listener.current === mine) {
        listener.current = null;
        setMic({ is: 'failed', why: error instanceof Error ? error.message : 'The microphone did not open.' });
      }
      return false;
    }
  }, []);

  useEffect(() => {
    void loadEarNotes();
    return () => {
      sounding.current?.();
      listener.current?.close();
      listener.current = null;
    };
  }, []);

  /** `quiet` leaves the microphone out: the player marks it himself. */
  const io = useCallback((quiet: boolean): EarIo => ({
    play: (notes) => {
      sounding.current?.();
      const { sec, stop: end } = playEarNotes(notes);
      sounding.current = end;
      listener.current?.deafFor(sec);
      return sec;
    },
    stop,
    listen: quiet ? null : (ears) => listener.current?.hear(ears) ?? (() => {}),
    rng: Math.random,
    later: (fn, sec) => {
      const t = setTimeout(fn, sec * 1000);
      return () => clearTimeout(t);
    },
  }), [stop]);
  const level = useCallback(() => listener.current?.level ?? 0, []);
  const deaf = useCallback(() => listener.current?.deaf ?? false, []);

  return useMemo(() => ({ io, mic, openMic, closeMic, level, deaf }), [io, mic, openMic, closeMic, level, deaf]);
}
export type EarSetup = ReturnType<typeof useEarIo>;
