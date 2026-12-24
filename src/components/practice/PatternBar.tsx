import { useCallback, useEffect, useRef } from 'react';
import clsx from 'clsx';
import { ICON_STROKE } from '../icons/Icon';
import { armDirectionAt, countAt, slotsPerBarOf, type Pattern, type SlotStroke } from '../../lib/strumPattern';
import './patternBar.css';

/**
 * One bar of eight eighth-note slots, or a two-bar phrase drawn as one lane of sixteen.
 * - A pick sits above the strings on a downstroke and below on an upstroke. Filled sounds, outline not.
 * - A cross on the strings is a percussive slap. Its pick stays filled because it still strikes.
 * - A marker zigzags across the strings once a slot, sounding or not: the arm keeps moving.
 * - The count (1 & 2 &) sits beyond each pick, bright where the pattern sounds. Only those light up.
 * - A heard strum is an accent stroke where it actually landed inside its slot.
 * Bone colour is the grid the player is measured against; the accent is the player.
 */

/** What happened at one slot, as far as the surface is concerned. */
export type SlotMarkState =
  /** Nothing yet: the arm has not reached it, or nothing is being measured. */
  | 'idle'
  | 'struck'
  | 'missed'
  | 'added'
  /**
   * Expected, nothing arrived, and no up strum in the run arrived either. That
   * is a level the microphone could not reach rather than a strum the player
   * did not play, so it is drawn as an absence of evidence: see `upStrumsUnheard`
   * in src/lib/patternDeck.ts.
   */
  | 'unheard';

export interface SlotView {
  state: SlotMarkState;
  /**
   * Where inside the slot the strum landed, in slots. Negative is early. Only
   * meaningful once something has been struck.
   */
  at?: number;
  /**
   * Share of the run's bars this slot was struck in, 0 to 1. Weights the stroke
   * on a summary row, so a slot struck in half the bars reads as half there
   * rather than as either kind of absolute.
   */
  share?: number;
}

/** How far from its slot a stroke may be drawn before it would sit on its neighbour. */
const MAX_DRAWN_OFFSET = 0.45;

export type BarSize = 'live' | 'card' | 'deck';

interface Props {
  pattern: Pattern;
  /**
   * Where the arm is, in slots from the phrase start, read once a frame. A function so the marker's
   * style is written directly and 60fps motion stays out of React, on a thread shared with the analyser.
   * Null means no click is running, and the marker must not sweep then.
   */
  sweepAt?: () => number | null;
  /** One entry per slot. Absent draws the pattern by itself. */
  slots?: readonly SlotView[];
  size?: BarSize;
  /** A deck card's standing, which decides how present the whole row is drawn. */
  standing?: 'new' | 'learning' | 'automatic';
  className?: string;
  label: string;
}

/**
 * Height of the count's stem at a slot. Eighths need three heights (1 + 2 +); sixteenths need a
 * fourth so "1 e + a" still shows the beat, with the "and" at its own middle height.
 */
function stemTier(within: number, slotsPerBeat: number, beatsPerBar: number): string {
  if (within === 0) return 'is-one';
  // 6/8's second weight, on beat four: taller than a beat and shorter than one,
  // which is exactly what the click does with it.
  if (beatsPerBar === 6 && within === 3 * slotsPerBeat) return 'is-four';
  if (within % slotsPerBeat === 0) return 'is-beat';
  if (within % (slotsPerBeat / 2) === 0) return 'is-and';
  return 'is-sixteenth';
}

/**
 * Which way the arm is going through a slot.
 *
 * Parity, not the pattern. The arm is a pendulum from the elbow: it is on its
 * way down through every even slot and up through every odd one whatever the
 * pattern asks of it, so a ghost knows its own direction.
 */
function directionAt(slot: number, expected: SlotStroke): 'D' | 'U' {
  // A slap goes through this branch with the ghosts: it is played with whichever
  // way the arm is already travelling, and has no direction to state.
  return expected === 'D' || expected === 'U' ? expected : armDirectionAt(slot);
}

/**
 * The app's plectrum outline, drawn here instead of through the icon set because this needs to fill
 * it, flip it and size it from CSS (so narrow phones can shrink it). The stroke thins with the glyph.
 */
function Pick({ up, filled }: { up: boolean; filled: boolean }) {
  return (
    <svg className="pb-pick" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M12 3.6c3.7 0 6.6 2.2 6.6 5.4 0 3.5-3.3 8-5.4 10.3a1.6 1.6 0 0 1-2.4 0C8.7 17 5.4 12.5 5.4 9c0-3.2 2.9-5.4 6.6-5.4Z"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={ICON_STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
        transform={up ? 'rotate(180 12 12)' : undefined}
      />
    </svg>
  );
}

export function PatternBar({
  pattern,
  sweepAt,
  slots,
  size = 'live',
  standing,
  className,
  label,
}: Props) {
  const armRef = useRef<HTMLSpanElement | null>(null);
  const laneRef = useRef<HTMLDivElement | null>(null);
  // The lane's width, kept here so the frame loop below never reads geometry.
  const laneWidthRef = useRef(0);
  // The written count, one element per slot, so the frame loop can light the
  // one the arm is crossing without asking React to render.
  const countRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const length = pattern.slots.length;
  const perBar = slotsPerBarOf(pattern);
  const bars = length / perBar;

  /** The x of a slot's centre, as a percentage of the whole phrase. */
  const centreOf = useCallback(
    (slot: number, offset = 0): string => `${((slot + 0.5 + offset) / length) * 100}%`,
    [length],
  );

  // The lane's own width, measured when it changes and never inside the frame
  // loop. The arm moves across a percentage of the lane, and asking the element
  // for that percentage sixty times a second is a layout read wedged between
  // sixty layout writes, which is the one shape of animation a browser cannot
  // keep off the main thread.
  useEffect(() => {
    const lane = laneRef.current;
    if (!lane || !sweepAt) return;
    laneWidthRef.current = lane.clientWidth;
    const observer = new ResizeObserver(([entry]) => {
      laneWidthRef.current = entry.contentRect.width;
    });
    observer.observe(lane);
    return () => observer.disconnect();
  }, [sweepAt]);

  // Writes the arm's position straight to the element. It crosses the strings at each slot's centre,
  // alternating direction. Both axes use one transform: animating `left` would force layout every frame
  // while the mic, metronome and often a camera are running.
  useEffect(() => {
    if (!sweepAt) return;
    let lit = -1;
    const light = (slot: number) => {
      if (slot === lit) return;
      countRefs.current[lit]?.classList.remove('is-now');
      countRefs.current[slot]?.classList.add('is-now');
      lit = slot;
    };
    let frame = requestAnimationFrame(function draw() {
      frame = requestAnimationFrame(draw);
      const arm = armRef.current;
      if (!arm) return;
      const at = sweepAt();
      if (at === null || !Number.isFinite(at)) {
        arm.style.opacity = '0';
        light(-1);
        return;
      }
      const phase = ((at % length) + length) % length;
      light(Math.floor(phase));
      const inSlot = phase % 1;
      const descending = Math.floor(phase) % 2 === 0;
      const travel = descending ? inSlot * 2 - 1 : 1 - inSlot * 2;
      const across = (phase / length) * laneWidthRef.current;
      arm.style.opacity = '1';
      arm.style.transform =
        `translate(calc(${across}px - 50%), calc(-50% + ${travel * 46}%))`;
    });
    return () => {
      cancelAnimationFrame(frame);
      light(-1);
    };
  }, [sweepAt, length]);

  return (
    <div
      className={clsx(
        'pattern-bar',
        `is-${size}`,
        bars > 1 && 'is-phrase',
        standing && `is-${standing}`,
        className,
      )}
      role="img"
      aria-label={label}
    >
      <div className="pb-lane" ref={laneRef}>
        {/* The count, drawn rather than written: a full stem on every beat one,
            a shorter one on the other beats, a short one on every "and". The row
            reads as 1 + 2 + 3 + 4 + without any of it being text. */}
        {pattern.slots.map((_, slot) => (
          <span
            key={`stem-${slot}`}
            className={clsx('pb-stem', stemTier(slot % perBar, pattern.slotsPerBeat, pattern.beatsPerBar))}
            style={{ left: centreOf(slot) }}
          />
        ))}

        {/* Where one bar ends and the next begins. Only ever drawn on a phrase:
            on a single bar the row's own edges are the bar lines, and a rule
            through the middle of it would say a division that is not there. */}
        {Array.from({ length: bars - 1 }, (_, i) => (
          <span
            key={`barline-${i}`}
            className="pb-barline"
            style={{ left: `${((i + 1) / bars) * 100}%` }}
          />
        ))}

        {/* The strings the pick crosses. The app's established hairline. */}
        <span className="rail-wire pb-strings" />

        {pattern.slots.map((expected, slot) => {
          const view = slots?.[slot];
          const state = view?.state ?? 'idle';
          const up = directionAt(slot, expected) === 'U';
          const landed = state === 'struck' || state === 'added';
          const offset = landed
            ? Math.max(-MAX_DRAWN_OFFSET, Math.min(MAX_DRAWN_OFFSET, view?.at ?? 0))
            : 0;
          return (
            <span key={`slot-${slot}`} className="pb-slot">
              <span
                className={clsx(
                  'pb-pick-mark',
                  up ? 'is-up' : 'is-down',
                  expected ? 'is-sounded' : 'is-ghost',
                  state === 'missed' && 'is-missed',
                  state === 'unheard' && 'is-unheard',
                )}
                style={{ left: centreOf(slot) }}
              >
                <Pick up={up} filled={!!expected && state !== 'unheard'} />
              </span>
              <span
                ref={(el) => {
                  countRefs.current[slot] = el;
                }}
                className={clsx(
                  'pb-count',
                  up ? 'is-up' : 'is-down',
                  expected ? 'is-sounded' : 'is-ghost',
                  (state === 'missed' || state === 'unheard') && 'is-missed',
                )}
                style={{ left: centreOf(slot) }}
                aria-hidden="true"
              >
                {countAt(slot, pattern)}
              </span>
              {expected === 'X' && (
                <span
                  className={clsx('pb-mute', state === 'missed' && 'is-missed')}
                  style={{ left: centreOf(slot) }}
                />
              )}
              {landed && (
                <span
                  className={clsx('pb-stroke', state === 'added' ? 'is-added' : 'is-struck')}
                  style={{
                    left: centreOf(slot, offset),
                    opacity: view?.share === undefined ? undefined : 0.4 + 0.6 * view.share,
                  }}
                />
              )}
            </span>
          );
        })}

        {/* The arm. It never stops, and it is bone rather than accent because it
            is the grid the player is measured against, not the player. */}
        {sweepAt && <span ref={armRef} className="pb-arm" />}
      </div>
    </div>
  );
}
